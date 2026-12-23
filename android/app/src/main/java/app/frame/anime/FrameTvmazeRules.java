package app.frame.anime;

import java.text.SimpleDateFormat;
import java.text.ParsePosition;
import java.util.Locale;
import java.util.TimeZone;
import java.util.List;

/** Pure alert eligibility shared with the confirmed-range web rules. */
final class FrameTvmazeRules {
    static final long WINDOW = 48L * 60 * 60 * 1000;
    static final class Link {
        final String key, title;
        final int show, season, from, to, localFrom, watched;
        final long confirmed;
        Link(String key, String title, int show, int season, int from, int to, int localFrom, int watched, long confirmed) {
            this.key=key; this.title=title; this.show=show; this.season=season;
            this.from=from; this.to=to; this.localFrom=localFrom; this.watched=watched; this.confirmed=confirmed;
        }
        boolean valid(long now) {
            return key!=null && !key.isEmpty() && key.length()<1000 && title!=null && !title.isEmpty() && title.length()<=300
                && show>0 && season>0 && from>0 && to>=from && (long)to-from<10000
                && localFrom>0 && (long)localFrom+to-from<=10000 && watched>=0 && confirmed>0 && confirmed<=now+60000;
        }
        int localEnd() { return localFrom+to-from; }
    }
    static boolean overlap(int a,int b,int c,int d) { return a<=d && c<=b; }
    static boolean conflict(Link a,Link b) {
        return (a.show==b.show && a.season==b.season && overlap(a.from,a.to,b.from,b.to))
            || (a.key.equals(b.key) && overlap(a.localFrom,a.localEnd(),b.localFrom,b.localEnd()));
    }
    static long timestamp(String stamp) {
        if(stamp==null || !stamp.matches("[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}(?:\\.[0-9]{1,9})?(?:[zZ]|[+-][0-9]{2}:[0-9]{2})"))return -1;
        String adjusted=stamp.substring(0,19);
        int zone=Math.max(stamp.lastIndexOf('+'),stamp.lastIndexOf('-'));
        if(zone<19)zone=stamp.length()-1;
        String fraction=stamp.substring(19,zone);
        String ms=fraction.isEmpty()?"000":(fraction.substring(1)+"000").substring(0,3);
        adjusted+="."+ms+stamp.substring(zone).toUpperCase(Locale.ROOT);
        SimpleDateFormat format=new SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSSXXX",Locale.ROOT);
        format.setLenient(false);format.setTimeZone(TimeZone.getTimeZone("UTC"));
        ParsePosition pos=new ParsePosition(0);java.util.Date date=format.parse(adjusted,pos);
        return date!=null && pos.getIndex()==adjusted.length()?date.getTime():-1;
    }
    static final class Match {
        final Link link; final int episode;
        Match(Link link,int episode) { this.link=link; this.episode=episode; }
        String id() { return link.key+"#"+episode; }
    }
    static Match match(List<Link> links,int show,int season,int number,long aired,long since,long now) {
        if(show<=0 || season<=0 || number<=0 || since<=0 || aired<=since || aired>now || aired<now-WINDOW)return null;
        Link chosen=null;
        for(Link l:links)if(l.show==show && l.season==season && number>=l.from && number<=l.to){
            if(chosen!=null)return null; chosen=l;
        }
        if(chosen==null || aired<=chosen.confirmed)return null;
        int local=chosen.localFrom+number-chosen.from;
        return local>chosen.watched?new Match(chosen,local):null;
    }
}
