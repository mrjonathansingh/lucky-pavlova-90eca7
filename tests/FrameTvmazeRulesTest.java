package app.frame.anime;

import java.util.Arrays;
import java.util.Collections;
import java.util.List;

/** JVM fixtures: no Android device or network required. */
public final class FrameTvmazeRulesTest {
    static void check(boolean ok,String why){if(!ok)throw new AssertionError(why);}
    public static void main(String[] args){
        long aired=FrameTvmazeRules.timestamp("2026-12-23T10:00:00-04:00");
        long now=FrameTvmazeRules.timestamp("2026-12-23T15:00:00Z");
        long since=aired-1000;
        check(aired==1798034400000L,"timezone conversion");
        check(now-aired==3600000L,"time difference");
        check(FrameTvmazeRules.timestamp("2026-12-23T14:00:00.123Z")==aired+123,"fractional time");
        check(FrameTvmazeRules.timestamp("2026-12-23T14:00:00")==-1,"timezone required");
        check(FrameTvmazeRules.timestamp("2026-02-30T14:00:00Z")==-1,"invalid date");
        FrameTvmazeRules.Link l=new FrameTvmazeRules.Link("[\"ani:10\",\"mal:20\"]","Example",100,2,13,15,1,1,since);
        List<FrameTvmazeRules.Link> links=Collections.singletonList(l);
        check(l.valid(now),"valid range");
        FrameTvmazeRules.Match m=FrameTvmazeRules.match(links,100,2,14,aired,since,now);
        check(m!=null&&m.episode==2,"split cour range offset");
        check(m.id().equals(l.key+"#2"),"stable dedup ID");
        check(FrameTvmazeRules.match(links,100,2,13,aired,since,now)==null,"watched episode");
        check(FrameTvmazeRules.match(links,100,1,14,aired,since,now)==null,"different season");
        check(FrameTvmazeRules.match(links,101,2,14,aired,since,now)==null,"different show");
        check(FrameTvmazeRules.match(links,100,2,16,aired,since,now)==null,"outside range");
        check(FrameTvmazeRules.match(links,100,2,14,now+1,since,now)==null,"future");
        check(FrameTvmazeRules.match(links,100,2,14,aired,aired,now)==null,"before opt in");
        check(FrameTvmazeRules.match(links,100,2,14,aired,since,now+FrameTvmazeRules.WINDOW)==null,"outside 48h");
        check(FrameTvmazeRules.match(Collections.emptyList(),100,2,14,aired,since,now)==null,"removed link");
        check(FrameTvmazeRules.match(Arrays.asList(l,l),100,2,14,aired,since,now)==null,"ambiguous ranges");
        FrameTvmazeRules.Link newer=new FrameTvmazeRules.Link(l.key,l.title,100,2,13,15,1,0,aired);
        check(FrameTvmazeRules.match(Collections.singletonList(newer),100,2,14,aired,since,now)==null,"before confirmation");
        check(FrameTvmazeRules.conflict(l,newer),"overlap");
        check(!new FrameTvmazeRules.Link("x","x",1,1,1,3,9999,0,since).valid(now),"range bound");
        System.out.println("20 native matching fixtures passed");
    }
}
