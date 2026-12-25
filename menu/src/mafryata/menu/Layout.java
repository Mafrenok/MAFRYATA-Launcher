package mafryata.menu;

import java.util.*;

final class Layout {
    static final int W=1672, H=1620, BG=941, CONTROLS=944;
    // The empty area between the button rows and the switch fits a transparent player.
    static final int PLAYER_X=1264, PLAYER_Y=952, PLAYER_W=384, PLAYER_H=576;
    final int width,height;
    final double scale;
    final List<Rect> parts=new ArrayList<>();
    static final class Rect {
        final int action,x,y,w,h,u,v,sw,sh,hover;
        Rect(int id,int x,int y,int w,int h,int u,int v,int sw,int sh,int hover) {
            this.action=id; this.x=x; this.y=y;this.w=w;this.h=h;
            this.u=u;this.v=v;this.sw=sw;this.sh=sh;this.hover=hover;
        }
        boolean inside(double px,double py){return px>=x&&py>=y&&px<x+w&&py<y+h;}
        int sourceX(double px,double py){return u+(inside(px,py)?hover:0);}
    }
    Layout(int w,int h,boolean standard){
        width=w;height=h;
        scale=Math.min(w/420.0,h/270.0);
        if(!standard) {
            int cropW=Math.min(W,(int)Math.round(BG*(double)w/h));
            int cropH=Math.min(BG,(int)Math.round(W*(double)h/w));
            parts.add(new Rect(-1,0,0,w,h,(W-cropW)/2,(BG-cropH)/2,cropW,cropH,0));
            if(Boolean.getBoolean("mafryata.player")){
                int pw=size(136),ph=size(204);
                parts.add(new Rect(-2,Math.round(w*.775f)-pw/2, (h-ph)/2+size(10),
                                   pw,ph,PLAYER_X,PLAYER_Y,PLAYER_W,PLAYER_H,0));
            }
            int x=Math.round(w*.077f), y=(h-size(170))/2;
            sprite(-1,x,y,0,438,608,152,0);
            for(int i=0;i<4;i++)sprite(i,x,y+size(51+31*i),0,108*i,608,100,640);
        }
        sprite(4,size(10),size(10),standard?824:0,598,400,72,412);
    }
    int size(double n){return Math.max(1,(int)Math.round(scale*n));}
    private void sprite(int id,int x,int y,int u,int v,int sw,int sh,int hover) {
        parts.add(new Rect(id,x,y,size(sw/4.),size(sh/4.),u,CONTROLS+v,sw,sh,hover));
    }
    int hit(double x,double y) {
        for(Rect r:parts) if(r.action>=0&&r.inside(x,y))return r.action;
        return -1;
    }
}
