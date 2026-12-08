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
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.Locale;
import java.util.Set;

/** Separate development-only TVmaze background alerts. Best effort, not exact alarms. */
public class FramePlayAlertJob extends JobService {
    private static final int JOB=14901;
    private static final String PREF="frame_play_alert_job_v1", CHANNEL="frame_play_episode_alerts";
    private volatile Thread worker;
    private static SharedPreferences prefs(Context c){return c.getSharedPreferences(PREF,MODE_PRIVATE);}
    static boolean configure(Context c,String raw){
        if(raw==null||raw.length()>300000)return false;
        try{
            JSONObject in=new JSONObject(raw);boolean enabled=in.optBoolean("enabled",false);
            JSONArray maps=in.optJSONArray("mappings"), watches=in.optJSONArray("watches");
            if(enabled&&(maps==null||watches==null||maps.length()>200||watches.length()>20))return false;
            JSONArray cleanMaps=new JSONArray(), cleanWatches=new JSONArray();
            if(enabled){
                for(int i=0;i<maps.length();i++){
                    JSONObject m=maps.optJSONObject(i);if(m==null)continue;
                    String key=m.optString("key"),title=m.optString("title");
                    int show=m.optInt("showId"),season=m.optInt("season"),from=m.optInt("from"),to=m.optInt("to"),local=m.optInt("localFrom");
                    if(key.isEmpty()||key.length()>1000||title.isEmpty()||title.length()>300||show<=0||season<=0||from<=0||to<from||local<=0||(long)local+to-from>10000)continue;
                    cleanMaps.put(new JSONObject().put("key",key).put("title",title).put("showId",show).put("season",season).put("from",from).put("to",to).put("localFrom",local));
                }
                for(int i=0;i<watches.length();i++){
                    JSONObject w=watches.optJSONObject(i);if(w==null)continue;
                    String key=w.optString("key");int watched=w.optInt("watched",-1);long since=w.optLong("since");
                    if(key.isEmpty()||key.length()>1000||watched<0||watched>10000||since<=0||since>System.currentTimeMillis()+60000)continue;
                    cleanWatches.put(new JSONObject().put("key",key).put("watched",watched).put("since",since));
                }
            }
            SharedPreferences p=prefs(c);
            synchronized(FramePlayAlertJob.class){
                if(!p.edit().putBoolean("enabled",enabled).putString("maps",cleanMaps.toString()).putString("watches",cleanWatches.toString()).putLong("revision",p.getLong("revision",0)+1).commit())return false;
            }
            JobScheduler scheduler=c.getSystemService(JobScheduler.class);if(scheduler==null)return false;
            if(!enabled||cleanMaps.length()==0||cleanWatches.length()==0){scheduler.cancel(JOB);return true;}
            NotificationManager nm=c.getSystemService(NotificationManager.class);
            if(Build.VERSION.SDK_INT>=26&&nm!=null)nm.createNotificationChannel(new NotificationChannel(CHANNEL,"FRAME Play episode alerts",NotificationManager.IMPORTANCE_DEFAULT));
            if(scheduler.getPendingJob(JOB)!=null)return true;
            JobInfo job=new JobInfo.Builder(JOB,new ComponentName(c,FramePlayAlertJob.class)).setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY).setPersisted(true).setPeriodic(60*60*1000L).build();
            return scheduler.schedule(job)==JobScheduler.RESULT_SUCCESS;
        }catch(Exception e){return false;}
    }
    @Override public boolean onStartJob(JobParameters params){
        Thread t=new Thread(()->{try{poll();}catch(Exception ignored){}finally{if(worker==Thread.currentThread()){worker=null;jobFinished(params,false);}}},"frame-play-alerts");
        worker=t;t.start();return true;
    }
    @Override public boolean onStopJob(JobParameters params){Thread t=worker;worker=null;if(t!=null)t.interrupt();return true;}
    private boolean permitted(){NotificationManager nm=getSystemService(NotificationManager.class);return nm!=null&&nm.areNotificationsEnabled()&&(Build.VERSION.SDK_INT<33||checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)==PackageManager.PERMISSION_GRANTED);}
    private boolean active(SharedPreferences p,long revision){return !Thread.currentThread().isInterrupted()&&p.getBoolean("enabled",false)&&p.getLong("revision",-1)==revision&&permitted();}
    private static long timestamp(String s){
        if(s==null||!s.matches("\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}(\\.\\d{3})?(Z|[+-]\\d{2}:\\d{2})"))return -1;
        try{SimpleDateFormat f=new SimpleDateFormat(s.contains(".")?"yyyy-MM-dd'T'HH:mm:ss.SSSXXX":"yyyy-MM-dd'T'HH:mm:ssXXX",Locale.ROOT);f.setLenient(false);return f.parse(s).getTime();}catch(Exception e){return -1;}
    }
    private void poll() throws Exception{
        SharedPreferences p=prefs(this);long revision=p.getLong("revision",-1),now=System.currentTimeMillis();if(!active(p,revision))return;
        JSONArray maps=new JSONArray(p.getString("maps","[]")),watches=new JSONArray(p.getString("watches","[]"));
        Set<Integer> shows=new LinkedHashSet<>();Set<String> subscribed=new HashSet<>();
        for(int i=0;i<watches.length();i++)subscribed.add(watches.getJSONObject(i).getString("key"));
        for(int i=0;i<maps.length();i++){JSONObject m=maps.getJSONObject(i);if(subscribed.contains(m.getString("key")))shows.add(m.getInt("showId"));}
        for(int show:shows){
            if(!active(p,revision))return;
            JSONArray data;try{data=request(show);}catch(Exception e){continue;}
            for(int i=0;i<data.length();i++){
                if(!active(p,revision))return;JSONObject e=data.optJSONObject(i);if(e==null)continue;
                int season=e.optInt("season"),number=e.optInt("number");long aired=timestamp(e.optString("airstamp",null));
                if(season<=0||number<=0||aired<now-172800000L||aired>now)continue;
                JSONObject match=null;int matched=0;
                for(int j=0;j<maps.length();j++){JSONObject m=maps.getJSONObject(j);if(m.getInt("showId")==show&&m.getInt("season")==season&&number>=m.getInt("from")&&number<=m.getInt("to")){match=m;matched++;}}
                if(matched!=1)continue;
                String key=match.getString("key");int ep=match.getInt("localFrom")+number-match.getInt("from");JSONObject watch=null;
                for(int j=0;j<watches.length();j++){JSONObject w=watches.getJSONObject(j);if(key.equals(w.getString("key"))){watch=w;break;}}
                if(watch==null||aired<=watch.getLong("since")||ep<=watch.getInt("watched"))continue;
                String seenKey=key+":"+ep;
                synchronized(FramePlayAlertJob.class){
                    if(!active(p,revision))return;
                    Set<String> seen=new HashSet<>(p.getStringSet("seen",new HashSet<>()));
                    if(seen.contains(seenKey))continue;
                    notifyEpisode(match.getString("title"),ep,seenKey);
                    seen.add(seenKey);if(seen.size()>4000)seen.remove(seen.iterator().next());p.edit().putStringSet("seen",seen).apply();
                }
            }
            Thread.sleep(600);
        }
    }
    private static JSONArray request(int show)throws Exception{
        HttpURLConnection c=(HttpURLConnection)new URL("https://api.tvmaze.com/shows/"+show+"/episodes").openConnection();
        try{c.setConnectTimeout(8000);c.setReadTimeout(8000);c.setInstanceFollowRedirects(false);c.setRequestProperty("Accept","application/json");
            if(c.getResponseCode()!=200)throw new Exception("TVmaze unavailable");
            try(InputStream in=c.getInputStream();ByteArrayOutputStream out=new ByteArrayOutputStream()){byte[] b=new byte[8192];int n;while((n=in.read(b))!=-1){out.write(b,0,n);if(out.size()>8000000)throw new Exception("Response too large");}return new JSONArray(out.toString("UTF-8"));}
        }finally{c.disconnect();}
    }
    private void notifyEpisode(String title,int episode,String key){
        NotificationManager nm=getSystemService(NotificationManager.class);if(nm==null)return;
        Intent launch=new Intent(this,MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP|Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent action=PendingIntent.getActivity(this,0,launch,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
        Notification.Builder b=Build.VERSION.SDK_INT>=26?new Notification.Builder(this,CHANNEL):new Notification.Builder(this);
        b.setSmallIcon(android.R.drawable.ic_dialog_info).setContentTitle(title).setContentText("Episode "+episode+" has aired according to TVmaze").setAutoCancel(true).setContentIntent(action);
        nm.notify(key.hashCode(),b.build());
    }
}
