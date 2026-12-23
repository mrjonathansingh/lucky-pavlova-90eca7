package app.frame.anime;

import android.Manifest;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.job.JobInfo;
import android.app.job.JobParameters;
import android.app.job.JobScheduler;
import android.app.job.JobService;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.os.Build;
import org.json.JSONArray;
import org.json.JSONObject;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;

/** Opt-in, best-effort Android background airing checks; no exact alarms or server. */
public class FrameEpisodeAlertJob extends JobService {
    private static final int JOB = 13401;
    private static final String CHANNEL = "frame_episode_alerts";
    private static final String PREF = "frame_episode_alerts_134";
    private volatile Thread worker;
    private static SharedPreferences prefs(Context c) { return c.getSharedPreferences(PREF, MODE_PRIVATE); }

    static boolean configure(Context c, String raw) {
        if (raw == null || raw.length() > 100000) return false;
        try {
            JSONObject in = new JSONObject(raw);
            boolean enabled = in.optBoolean("enabled", false);
            long since = in.optLong("since", 0L);
            JSONArray watch = in.optJSONArray("watch");
            if (enabled && (since <= 0 || since > System.currentTimeMillis()+60000 || watch == null || watch.length()>1000)) return false;
            JSONArray cleaned = new JSONArray();
            if (enabled) for (int i=0;i<watch.length();i++) {
                JSONObject row = watch.optJSONObject(i);
                if (row == null) continue;
                String id=row.optString("id");
                if (!id.matches("(ani-)?[1-9][0-9]{0,9}")) continue;
                cleaned.put(new JSONObject().put("id",id).put("watched",Math.max(0,row.optInt("watched"))));
            }
            SharedPreferences p=prefs(c);
            long previous=p.getLong("since",0);
            SharedPreferences.Editor edit=p.edit().putBoolean("enabled",enabled).putLong("since",since).putString("watch",cleaned.toString());
            if (since!=previous) edit.remove("seen");
            if (!edit.commit()) return false;
            JobScheduler scheduler=c.getSystemService(JobScheduler.class);
            if (scheduler==null) return false;
            if (!enabled || cleaned.length()==0) {scheduler.cancel(JOB);return true;}
            NotificationManager nm=c.getSystemService(NotificationManager.class);
            if (Build.VERSION.SDK_INT>=26 && nm!=null) nm.createNotificationChannel(new NotificationChannel(CHANNEL,"New anime episodes",NotificationManager.IMPORTANCE_DEFAULT));
            if(scheduler.getPendingJob(JOB)==null){
                JobInfo info=new JobInfo.Builder(JOB,new ComponentName(c,FrameEpisodeAlertJob.class))
                    .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY).setPersisted(true)
                    .setPeriodic(60*60*1000L).build();
                return scheduler.schedule(info)==JobScheduler.RESULT_SUCCESS;
            }
            return true;
        } catch(Exception e){return false;}
    }

    @Override public boolean onStartJob(JobParameters params) {
        Thread t=new Thread(()->{
            try{poll();}catch(Exception ignored){}
            finally{if(worker==Thread.currentThread()){worker=null;jobFinished(params,false);}}
        },"frame-episode-alerts");
        worker=t;t.start();return true;
    }
    @Override public boolean onStopJob(JobParameters params) {
        Thread t=worker;worker=null;if(t!=null)t.interrupt();return true;
    }
    private boolean permitted(){
        NotificationManager nm=getSystemService(NotificationManager.class);
        return nm!=null && nm.areNotificationsEnabled() && (Build.VERSION.SDK_INT<33 || checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)==PackageManager.PERMISSION_GRANTED);
    }
    private static Map<String,Integer> watches(SharedPreferences p)throws Exception{
        Map<String,Integer> out=new HashMap<>();
        JSONArray a=new JSONArray(p.getString("watch","[]"));
        for(int i=0;i<a.length();i++){JSONObject x=a.getJSONObject(i);out.put(x.getString("id"),x.optInt("watched"));}
        return out;
    }
    private void poll() throws Exception {
        SharedPreferences p=prefs(this);
        if(!p.getBoolean("enabled",false)||!permitted()||watches(p).isEmpty())return;
        long since=p.getLong("since",0),now=System.currentTimeMillis();
        if(since<=0)return;
        Set<String> seen=new HashSet<>(p.getStringSet("seen",new HashSet<>()));
        String query="query($page:Int,$start:Int,$end:Int){Page(page:$page,perPage:50){pageInfo{hasNextPage} airingSchedules(airingAt_greater:$start,airingAt_lesser:$end,sort:TIME_DESC){airingAt episode media{id idMal isAdult title{english romaji}}}}}";
        for(int page=1;page<=12;page++){
            if(Thread.currentThread().isInterrupted()||!p.getBoolean("enabled",false)||p.getLong("since",0)!=since)return;
            JSONObject vars=new JSONObject().put("page",page).put("start",Math.max(since,now-172800000L)/1000-1).put("end",now/1000+1);
            JSONObject response=request(new JSONObject().put("query",query).put("variables",vars));
            if(response.has("errors"))return;
            JSONObject result=response.getJSONObject("data").getJSONObject("Page");
            JSONArray rows=result.getJSONArray("airingSchedules");
            for(int i=0;i<rows.length();i++){
                if(Thread.currentThread().isInterrupted()||!p.getBoolean("enabled",false)||p.getLong("since",0)!=since||!permitted())return;
                JSONObject row=rows.optJSONObject(i);if(row==null)continue;
                JSONObject media=row.optJSONObject("media");if(media==null||media.optBoolean("isAdult"))continue;
                int id=media.optInt("id"),mal=media.optInt("idMal"),ep=row.optInt("episode");
                long time=row.optLong("airingAt")*1000L;
                if(id<=0||ep<=0||time<=since||time>now||time<now-172800000L)continue;
                Map<String,Integer> watch=watches(p);
                Integer a=watch.get("ani-"+id),b=watch.get(String.valueOf(mal));
                if((a==null&&b==null)||(a!=null&&a>=ep)||(b!=null&&b>=ep))continue;
                String key=id+":"+ep;if(seen.contains(key))continue;
                JSONObject title=media.optJSONObject("title");
                String name=title==null?"Anime":title.optString("english","");
                if(name.isEmpty()||"null".equals(name))name=title==null?"Anime":title.optString("romaji","Anime");
                synchronized(FrameTvmazeAlertJob.LOCK){
                    if(Thread.currentThread().isInterrupted()||!p.getBoolean("enabled",false)||p.getLong("since",0)!=since||!permitted())return;
                    notifyEpisode(name,ep,key);
                }
                seen.add(key);
                // A bounded per-opt-in ledger avoids repeated phone alerts.
                if(seen.size()>4000)seen.remove(seen.iterator().next());
                if(p.getBoolean("enabled",false)&&p.getLong("since",0)==since)p.edit().putStringSet("seen",new HashSet<>(seen)).apply();
            }
            if(!result.getJSONObject("pageInfo").optBoolean("hasNextPage"))break;
        }
    }
    private JSONObject request(JSONObject body)throws Exception{
        HttpURLConnection conn=(HttpURLConnection)new URL("https://graphql.anilist.co").openConnection();
        try{
            conn.setConnectTimeout(8000);conn.setReadTimeout(8000);conn.setRequestMethod("POST");conn.setDoOutput(true);
            conn.setRequestProperty("Content-Type","application/json");conn.setRequestProperty("Accept","application/json");
            try(OutputStream out=conn.getOutputStream()){out.write(body.toString().getBytes(StandardCharsets.UTF_8));}
            if(conn.getResponseCode()!=200)throw new Exception("Airing data unavailable");
            try(InputStream in=conn.getInputStream();ByteArrayOutputStream out=new ByteArrayOutputStream()){
                byte[] buf=new byte[8192];int n;
                while((n=in.read(buf))!=-1){out.write(buf,0,n);if(out.size()>2000000)throw new Exception("Response too large");}
                return new JSONObject(out.toString("UTF-8"));
            }
        }finally{conn.disconnect();}
    }
    private void notifyEpisode(String name,int episode,String key){
        NotificationManager nm=getSystemService(NotificationManager.class);if(nm==null)return;
        Intent launch=new Intent(this,MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP|Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent action=PendingIntent.getActivity(this,0,launch,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
        Notification.Builder b=Build.VERSION.SDK_INT>=26?new Notification.Builder(this,CHANNEL):new Notification.Builder(this);
        b.setSmallIcon(android.R.drawable.ic_dialog_info).setContentTitle(name).setContentText("Episode "+episode+" has aired").setAutoCancel(true).setContentIntent(action).setStyle(new Notification.BigTextStyle().bigText("Episode "+episode+" has aired according to AniList."));
        nm.notify(key.hashCode(),b.build());
    }
}
