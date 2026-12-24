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
import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

/** Optional background TVmaze checks; separate from the original AniList ledger. */
public final class FrameTvmazeAlertJob extends JobService {
    static final Object LOCK = new Object();
    private static final int JOB=14503, BATCH=20;
    private static final String PREF="frame_episode_alerts_tvmaze_1453", CHANNEL="frame_tvmaze_episode_alerts";
    private volatile Thread worker;
    private static SharedPreferences prefs(Context c){return c.getSharedPreferences(PREF,MODE_PRIVATE);}
    private static boolean legacyEnabled(Context c){return c.getSharedPreferences("frame_episode_alerts_134",MODE_PRIVATE).getBoolean("enabled",false);}
    // optInt coerces decimals and strings; provider and bridge numbers must be exact integers.
    private static int integer(JSONObject o,String key){
        Object value=o.opt(key);
        if(!(value instanceof Number))return -1;
        double n=((Number)value).doubleValue();
        return n>=0&&n<=Integer.MAX_VALUE&&n==Math.floor(n)?(int)n:-1;
    }
    private static List<FrameTvmazeRules.Link> links(JSONArray rows,long now)throws Exception{
        if(rows==null || rows.length()>500)throw new Exception("Invalid range list");
        List<FrameTvmazeRules.Link> out=new ArrayList<>();
        for(int i=0;i<rows.length();i++){
            JSONObject o=rows.getJSONObject(i);
            Object confirmation=o.opt("confirmedAt");
            if(!(confirmation instanceof Number))throw new Exception("Invalid confirmation");
            double stamp=((Number)confirmation).doubleValue();
            if(stamp!=Math.floor(stamp)||stamp<=0||stamp>now+60000)throw new Exception("Invalid confirmation");
            FrameTvmazeRules.Link l=new FrameTvmazeRules.Link(o.getString("key"),o.getString("title"),integer(o,"showId"),integer(o,"season"),integer(o,"from"),integer(o,"to"),integer(o,"localFrom"),integer(o,"watched"),(long)stamp);
            if(!l.valid(now))throw new Exception("Invalid range");
            for(FrameTvmazeRules.Link previous:out)if(FrameTvmazeRules.conflict(previous,l))throw new Exception("Overlapping ranges");
            out.add(l);
        }
        return out;
    }
    static void disable(Context c){
        synchronized(LOCK){
            prefs(c).edit().putBoolean("enabled",false).putString("links","[]").commit();
            JobScheduler scheduler=c.getSystemService(JobScheduler.class);
            if(scheduler!=null)scheduler.cancel(JOB);
        }
    }
    static boolean configure(Context c,String raw){
        synchronized(LOCK){
            try{
                if(raw==null||raw.length()>350000){disable(c);return false;}
                JSONObject in=new JSONObject(raw);
                if(!in.optBoolean("enabled",false)){disable(c);return true;}
                if(legacyEnabled(c)){disable(c);return false;}
                long now=System.currentTimeMillis(),since=in.optLong("since",0);
                if(since<=0||since>now+60000){disable(c);return false;}
                JSONArray rows=in.getJSONArray("links");
                links(rows,now);
                SharedPreferences p=prefs(c);
                SharedPreferences.Editor edit=p.edit().putBoolean("enabled",true).putLong("since",since).putString("links",rows.toString());
                if(since!=p.getLong("since",0))edit.remove("seen").remove("cursor");
                if(!edit.commit())return false;
                JobScheduler scheduler=c.getSystemService(JobScheduler.class);
                if(scheduler==null)return false;
                if(rows.length()==0){scheduler.cancel(JOB);return true;}
                NotificationManager nm=c.getSystemService(NotificationManager.class);
                if(Build.VERSION.SDK_INT>=26 && nm!=null)nm.createNotificationChannel(new NotificationChannel(CHANNEL,"TVmaze episode alerts (beta)",NotificationManager.IMPORTANCE_DEFAULT));
                if(scheduler.getPendingJob(JOB)!=null)return true;
                JobInfo info=new JobInfo.Builder(JOB,new ComponentName(c,FrameTvmazeAlertJob.class))
                    .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY).setPersisted(true).setPeriodic(60*60*1000L).build();
                return scheduler.schedule(info)==JobScheduler.RESULT_SUCCESS;
            }catch(Exception e){disable(c);return false;}
        }
    }
    static boolean testNotification(Context c){
        try{
            NotificationManager nm=c.getSystemService(NotificationManager.class);
            if(nm==null||!nm.areNotificationsEnabled())return false;
            if(Build.VERSION.SDK_INT>=26){
                nm.createNotificationChannel(new NotificationChannel(CHANNEL,"TVmaze episode alerts (beta)",NotificationManager.IMPORTANCE_DEFAULT));
                if(nm.getNotificationChannel(CHANNEL).getImportance()==NotificationManager.IMPORTANCE_NONE)return false;
            }
            Notification.Builder b=Build.VERSION.SDK_INT>=26?new Notification.Builder(c,CHANNEL):new Notification.Builder(c);
            b.setSmallIcon(android.R.drawable.ic_dialog_info).setContentTitle("FRAME notification test")
                .setContentText("Device notifications work. This is a test, not an episode alert.").setAutoCancel(true);
            nm.notify("frame-test",14600,b.build());return true;
        }catch(Exception unavailable){return false;}
    }
    private boolean permitted(){
        NotificationManager nm=getSystemService(NotificationManager.class);
        if(nm==null||!nm.areNotificationsEnabled()||(Build.VERSION.SDK_INT>=33&&checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)!=PackageManager.PERMISSION_GRANTED))return false;
        return Build.VERSION.SDK_INT<26||nm.getNotificationChannel(CHANNEL)==null||nm.getNotificationChannel(CHANNEL).getImportance()!=NotificationManager.IMPORTANCE_NONE;
    }
    private boolean active(SharedPreferences p,long since){
        return !Thread.currentThread().isInterrupted()&&p.getBoolean("enabled",false)&&p.getLong("since",0)==since&&!legacyEnabled(this)&&permitted();
    }
    @Override public boolean onStartJob(JobParameters params){
        Thread t=new Thread(()->{try{poll();}catch(Exception ignored){}finally{if(worker==Thread.currentThread()){worker=null;jobFinished(params,false);}}},"frame-tvmaze-alerts");
        worker=t;t.start();return true;
    }
    @Override public boolean onStopJob(JobParameters params){Thread t=worker;worker=null;if(t!=null)t.interrupt();return true;}
    private void poll()throws Exception{
        SharedPreferences p=prefs(this);long since=p.getLong("since",0);
        if(since<=0||!active(p,since))return;
        List<FrameTvmazeRules.Link> snapshot=links(new JSONArray(p.getString("links","[]")),System.currentTimeMillis());
        Set<Integer> unique=new LinkedHashSet<>();for(FrameTvmazeRules.Link l:snapshot)unique.add(l.show);
        List<Integer> ids=new ArrayList<>(unique);if(ids.isEmpty())return;
        int start=Math.max(0,p.getInt("cursor",0))%ids.size(),processed=0;
        for(int i=0;i<Math.min(BATCH,ids.size());i++){
            if(!active(p,since))return;
            int show=ids.get((start+i)%ids.size());
            if(i>0)Thread.sleep(650);
            if(!active(p,since))return;
            try{
                JSONArray episodes=request(show);
                String validatedJson=null;
                List<FrameTvmazeRules.Link> current=null;
                for(int j=0;j<episodes.length();j++){
                    if(!active(p,since))return;
                    JSONObject e=episodes.optJSONObject(j);
                    if(e==null||integer(e,"id")<=0)continue;
                    long aired=FrameTvmazeRules.timestamp(e.optString("airstamp",""));
                    synchronized(LOCK){
                        if(!active(p,since))return;
                        // Re-read latest confirmed links and progress after the network response.
                        String latest=p.getString("links","[]");
                        if(!latest.equals(validatedJson)){
                            current=links(new JSONArray(latest),System.currentTimeMillis());
                            validatedJson=latest;
                        }
                        FrameTvmazeRules.Match m=FrameTvmazeRules.match(current,show,integer(e,"season"),integer(e,"number"),aired,since,System.currentTimeMillis());
                        if(m==null)continue;
                        Set<String> seen=new HashSet<>(p.getStringSet("seen",new HashSet<>()));
                        if(seen.contains(m.id()))continue;
                        // Stable tag per mapped episode; re-posting after interruption replaces rather than stacks.
                        notifyEpisode(m);
                        seen.add(m.id());
                        if(seen.size()>4000){for(String old:new ArrayList<>(seen))if(!old.equals(m.id())){seen.remove(old);break;}}
                        p.edit().putStringSet("seen",seen).commit();
                    }
                }
            }catch(RateLimited e){break;}catch(InterruptedException e){throw e;}catch(Exception unavailable){/* retry in a later batch */}
            processed++;
        }
        synchronized(LOCK){if(active(p,since))p.edit().putInt("cursor",(start+processed)%ids.size()).apply();}
    }
    private static final class RateLimited extends Exception {}
    private static JSONArray request(int show)throws Exception{
        HttpURLConnection conn=(HttpURLConnection)new URL("https://api.tvmaze.com/shows/"+show+"/episodes").openConnection();
        try{
            conn.setInstanceFollowRedirects(false);conn.setConnectTimeout(8000);conn.setReadTimeout(8000);
            conn.setRequestProperty("Accept","application/json");
            int status=conn.getResponseCode();if(status==429)throw new RateLimited();if(status!=200)throw new Exception("TVmaze unavailable");
            try(InputStream in=conn.getInputStream();ByteArrayOutputStream out=new ByteArrayOutputStream()){
                byte[] buf=new byte[8192];int n;while((n=in.read(buf))!=-1){
                    if(Thread.currentThread().isInterrupted())throw new InterruptedException();
                    out.write(buf,0,n);if(out.size()>4000000)throw new Exception("Response too large");
                }
                return new JSONArray(out.toString("UTF-8"));
            }
        }finally{conn.disconnect();}
    }
    private void notifyEpisode(FrameTvmazeRules.Match m){
        NotificationManager nm=getSystemService(NotificationManager.class);if(nm==null)return;
        Intent launch=new Intent(this,MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP|Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent action=PendingIntent.getActivity(this,0,launch,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
        Notification.Builder b=Build.VERSION.SDK_INT>=26?new Notification.Builder(this,CHANNEL):new Notification.Builder(this);
        b.setSmallIcon(android.R.drawable.ic_dialog_info).setContentTitle(m.link.title)
            .setContentText("Episode "+m.episode+" scheduled time passed (TVmaze)").setAutoCancel(true)
            .setOnlyAlertOnce(true).setContentIntent(action);
        nm.notify("tvmaze:"+m.id(),14503,b.build());
    }
}
