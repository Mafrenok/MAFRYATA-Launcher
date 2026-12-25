package mafryata.menu;

import java.util.*;
import java.awt.*;
import java.awt.image.BufferedImage;
import java.io.File;
import javax.imageio.ImageIO;

/** Run from an empty working directory with the built jar and these classes on the classpath. */
public class MenuTest {
    static class Screen { int width=480,height=270; ListBox children=new ListBox(); }
    static class ListBox extends ArrayList<Object> {}
    static class TestButton {
        int width=98,height=20,x,y;
        Key component;
        TestButton(int x,int y,String key){this.x=x;this.y=y;component=new Key(key);}
    }
    static class Key {String key;Key(String key){this.key=key;}public String toString(){return key;}}
    static class Title extends Screen {
        int count, a,b;
        void perform(double x,double y){count++;a=(int)x;b=(int)y;}
        void legacy(int x,int y,int button){perform(x,y);}
        boolean modern(double x,double y,int button){perform(x,y);return true;}
        boolean latest(NewEvent e,boolean dbl){perform(e.x,e.y);return true;}
        boolean latest(Event event,boolean dbl){perform(event.x,event.y);return true;}
    }
    public static class NewEvent {
        double x,y; Info data;
        public NewEvent(double x,double y,Info data){this.x=x;this.y=y;this.data=data;}
        public boolean isLeftMouse(){return data.btn==1;}
    }
    static class Info { int btn=0; }
    public static class Event {
        double x,y; Info data;
        public Event(double x,double y,Info data){this.x=x;this.y=y;this.data=data;}
    }
    static void check(boolean v){if(!v)throw new AssertionError();}
    public static void main(String[]args)throws Exception{
        if(Menu.mode.toFile().exists())throw new IllegalStateException("Use an empty directory");
        boolean player=Boolean.getBoolean("mafryata.player");
        Title title=new Title();
        for(int i=0;i<4;i++)title.children.add(new TestButton(140,70+i*23,Menu.KEYS[i]));
        Menu.current=new java.lang.ref.WeakReference<Object>(title);
        for(int[] wh:new int[][]{{320,240},{480,270},{1280,720},{1920,1080},{3440,1440},{800,900}}){
            Menu.layout=new Layout(wh[0],wh[1],false);
            Layout classic=new Layout(wh[0],wh[1],true);
            check(classic.parts.size()==1 && classic.parts.get(0).action==4);
            check(Menu.layout.parts.stream().filter(r->r.action==-2).count()==(player?1:0));
            for(Layout.Rect r:Menu.layout.parts){
                if(r.action==-2) {
                    check(r.x>wh[0]/2 && r.u+r.sw<=Layout.W && r.v+r.sh<=Layout.H);
                    check(Menu.layout.hit(r.x+r.w/2,r.y+r.h/2)==-1);
                }
                check(r.x>=0&&r.y>=0&&r.x+r.w<=wh[0]&&r.y+r.h<=wh[1]);
                if(r.action<0)continue;
                int x=r.x+r.w/2,y=r.y+r.h/2;
                check(Menu.layout.hit(x,y)==r.action);
                if(r.action==4)continue;
                int before=title.count;
                check(Menu.click(title,"modern",x,y,0));
                check(Menu.oldClick(title,"legacy",x,y,0));
                check(Menu.event(title,"latest",new Event(x,y,new Info()),false));
                Info info=new Info();info.btn=3;
                check(Menu.event(title,"latest",new NewEvent(x,y,info),false));
                check(title.count==before+3);
                info.btn=1;
                check(Menu.event(title,"latest",new NewEvent(x,y,info),false));
                check(title.count==before+4&&title.a==189&&title.b==80+r.action*23);
            }
        }
        Menu.layout=new Layout(480,270,false);
        check(Menu.click(title,"modern",20,20,0)&&Menu.standard&&Menu.mode.toFile().exists());
        Menu.layout=new Layout(480,270,true);
        check(!Menu.click(title,"modern",230,120,0));
        check(Menu.click(title,"modern",20,20,0)&&!Menu.standard&&!Menu.mode.toFile().exists());
        Info left=new Info();left.btn=1;
        for(boolean standard:new boolean[]{false,true}){
            Menu.layout=new Layout(480,270,standard);
            check(Menu.event(title,"latest",new NewEvent(20,20,left),false)&&Menu.standard!=standard);
        }
        Menu.version="26.3";
        Menu.layout=new Layout(480,270,false);
        int count=title.count;
        check(Menu.event(title,"latest",new Event(80,119,left),false)&&title.count==count+1);
        if(player){
            check(Menu.event(title,"latest",new Event(370,120,left),false)&&Menu.dragging);
            Menu.rotate(418,190,true);
            check(Menu.yaw==6&&Menu.pitch==2);
            Menu.rotate(80,119,false);
            check(!Menu.dragging&&Menu.yaw==6&&title.count==count+1);
        }
        check(!Menu.failed);
        if(args.length>0) {
            BufferedImage atlas=Renderer.atlas(),preview=new BufferedImage(1920,1080,BufferedImage.TYPE_INT_RGB);
            Graphics2D g=preview.createGraphics();
            for(Layout.Rect r:new Layout(1920,1080,false).parts){
                g.drawImage(atlas,r.x,r.y,r.x+r.w,r.y+r.h,r.u,r.v,r.u+r.sw,r.v+r.sh,null);
            }
            g.dispose(); ImageIO.write(preview,"png",new File(args[0]));
        }
        System.out.println("Menu inputs, dimensions and switching OK");
    }
}
