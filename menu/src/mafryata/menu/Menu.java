package mafryata.menu;

import java.lang.reflect.*;
import java.nio.file.*;
import java.util.*;
import java.lang.ref.WeakReference;

/** Map menu actions to the real title-screen widgets. Minecraft still handles
 * demo mode, account restrictions, confirmation screens, sounds and world lists. */
public final class Menu {
    static String version;
    static final Path mode=Paths.get("config","mafryata-menu","classic");
    static boolean standard=Files.isRegularFile(mode), failed, forwarding;
    static Renderer renderer;
    static Layout layout;
    static Field width,height;
    static WeakReference<Object> current=new WeakReference<>(null);
    static Method mouseX,mouseY;
    static boolean dragging;
    static double startX,startY;
    static int yaw,pitch,startYaw,startPitch;
    static boolean held(ClassLoader loader){
        try{
            Class<?> s=Class.forName("org.lwjgl.sdl.SDLMouse",false,loader);
            return ((Integer)s.getMethod("SDL_GetMouseState",java.nio.FloatBuffer.class,java.nio.FloatBuffer.class).invoke(null,null,null)&1)!=0;
        }catch(Throwable ignored){}
        try{
            Class<?> g=Class.forName("org.lwjgl.glfw.GLFW",false,loader);
            long window=(Long)g.getMethod("glfwGetCurrentContext").invoke(null);
            return window!=0&&(Integer)g.getMethod("glfwGetMouseButton",long.class,int.class).invoke(null,window,0)==1;
        }catch(Throwable ignored){}
        try{return (Boolean)Class.forName("org.lwjgl.input.Mouse",false,loader).getMethod("isButtonDown",int.class).invoke(null,0);}
        catch(Throwable ignored){return false;}
    }
    static void rotate(int x,int y,boolean held){
        dragging=dragging&&held&&!standard;
        if(dragging){
            yaw=Math.floorMod(startYaw+(int)Math.round((x-startX)/(layout.scale*8)),24);
            pitch=Math.max(-2,Math.min(2,startPitch+(int)Math.round((y-startY)/(layout.scale*24))));
        }
        for(Layout.Rect r:layout.parts)if(r.action==-2){
            int frame=(pitch+2)*24+yaw;
            r.u=frame%12*r.sw;r.v=Layout.PLAYER_Y+frame/12*r.sh;
        }
    }
    static int primaryCode(Class<?> eventType){
        try{
            return Class.forName("com.mojang.blaze3d.platform.InputConstants",false,eventType.getClassLoader())
                .getField("MOUSE_BUTTON_LEFT").getInt(null);
        }catch(ReflectiveOperationException | LinkageError ignored){
            return "26.3".equals(version)?1:0;
        }
    }

    static List<Field> fields(Class<?> c,Class<?> wanted){
        List<Field> result=new ArrayList<>();
        for(Field f:c.getDeclaredFields()){
            if(!Modifier.isStatic(f.getModifiers())&&(wanted==null||wanted.isAssignableFrom(f.getType()))){
                f.setAccessible(true);result.add(f);
            }
        }
        return result;
    }
    static void fail(Throwable t) {
        failed=true;
        System.err.println("[Mafryata] Using standard game menu");
        t.printStackTrace();
    }
    public static boolean draw(Object screen,Object g,int mx,int my) {
        if(failed||standard)return false;
        return paint(screen,g,mx,my);
    }
    public static void switchBack(Object screen,Object g,int mx,int my){
        if(!failed&&standard)paint(screen,g,mx,my);
    }
    static boolean paint(Object screen,Object g,int mx,int my) {
        try{
            if(width==null) {
                Class<?> c=screen.getClass();
                while(c!=null&&!c.getName().equals(Renderer.title))c=c.getSuperclass();
                if(c==null)c=screen.getClass();
                List<Field> dims=fields(c.getSuperclass(),int.class);
                width=dims.get(0);height=dims.get(1);
                if(g!=null&&g.getClass().getName().endsWith(".GuiGraphicsExtractor")){
                    try{mouseX=g.getClass().getMethod("mouseX");mouseY=g.getClass().getMethod("mouseY");}
                    catch(NoSuchMethodException ignored){mouseX=null;}
                }
            }
            int w=width.getInt(screen),h=height.getInt(screen);
            if(w<=0||h<=0)return false;
            if(mouseX!=null){mx=(Integer)mouseX.invoke(g);my=(Integer)mouseY.invoke(g);}
            if(renderer==null)renderer=Renderer.create(screen,g);
            if(layout==null||layout.width!=w||layout.height!=h)layout=new Layout(w,h,standard);
            if(current.get()!=screen)current=new WeakReference<>(screen);
            rotate(mx,my,dragging&&held(screen.getClass().getClassLoader()));
            renderer.paint(g,layout,mx,my);
            return true;
        }catch(Throwable t){fail(t);return false;}
    }
    static void toggle() {
        standard=!standard;layout=null;
        try{
            Files.createDirectories(mode.getParent());
            if(standard) {if(!Files.exists(mode))Files.createFile(mode);}
            else Files.deleteIfExists(mode);
        }catch(Exception e){System.err.println("[Mafryata] Menu preference not saved: "+e);}
    }
    static final String[] KEYS={"menu.singleplayer","menu.multiplayer","menu.options","menu.quit"};
    // Return the center of the actual button instead of assuming a fixed row.
    static int[] target(Object screen,int action)throws Exception {
        int[] closest=null;
        int best=Integer.MAX_VALUE;
        for(Class<?> base=screen.getClass().getSuperclass();base!=null&&base!=Object.class;base=base.getSuperclass()){
            for(Field list:fields(base,List.class)){
                Object group=list.get(screen); if(group==null)continue;
                for(Object widget:(List<?>)group){
                    if(widget==null)continue;
                    for(Class<?> c=widget.getClass();c!=null&&c!=Object.class;c=c.getSuperclass()){
                        List<Field> ints=fields(c,int.class);
                        if(ints.size()<4)continue;
                        int w=ints.get(0).getInt(widget),h=ints.get(1).getInt(widget);
                        int x=ints.get(2).getInt(widget),y=ints.get(3).getInt(widget);
                        if(w<55||w>layout.width||h<10||h>46||x<0||y<0)continue;
                        int[] center={x+w/2,y+h/2};
                        boolean literal=false;
                        for(Field f:fields(c,null)){
                            if(f.getType().isPrimitive())continue;
                            Object label=f.get(widget);
                            if(label==null)continue;
                            if(label instanceof String){literal=true;continue;}
                            if(f.getType().getName().startsWith("java."))continue;
                            String s=label.toString();
                            if(s.contains(KEYS[action]))return center;
                        }
                        if(!literal)continue;
                        if(ints.size()>=5) {
                            int id=ints.get(4).getInt(widget);
                            if(id==new int[]{1,2,0,4}[action])return center;
                            continue;
                        }
                        // 1.13–1.15 use localized strings instead of text components.
                        int dx=center[0]-layout.width/2;
                        if(action<2&&w<145||action==2&&dx>=0||action==3&&dx<=0)continue;
                        int delta=Math.abs(y-(layout.height/4+48+new int[]{0,24,84,84}[action]));
                        if(delta<best&&delta<22){best=delta;closest=center;}
                    }
                }
            }
        }
        return closest;
    }
    interface NativeClick {void send(int x,int y)throws Exception;}
    static boolean route(Object screen,double x,double y,int button,NativeClick nativeClick) {
        if(failed||forwarding||layout==null||current.get()!=screen)return false;
        int id=layout.hit(x,y);
        if(button!=0)return !standard;
        dragging=false;
        if(!standard)for(Layout.Rect r:layout.parts)if(r.action==-2&&r.inside(x,y)){
            dragging=true;startX=x;startY=y;startYaw=yaw;startPitch=pitch;return true;
        }
        if(id==4){toggle();return true;}
        if(standard)return false;
        if(id<0)return true;
        try{
            int[] point=target(screen,id);
            if(point==null){toggle();System.out.println("[Mafryata] Using native controls for this screen");return true;}
            forwarding=true;
            nativeClick.send(point[0],point[1]);
        }catch(Throwable t){fail(t);}finally{forwarding=false;}
        return true;
    }
    static Method clickMethod(Object screen,String name,Class<?>... types)throws Exception{
        for(Class<?> c=screen.getClass();c!=null;c=c.getSuperclass()){
            try{Method m=c.getDeclaredMethod(name,types);m.setAccessible(true);return m;}
            catch(NoSuchMethodException ignored){}
        }
        throw new NoSuchMethodException(name);
    }
    public static boolean oldClick(Object screen,String name,int x,int y,int button){
        return route(screen,x,y,button,(a,b)->clickMethod(screen,name,int.class,int.class,int.class).invoke(screen,a,b,button));
    }
    public static boolean click(Object screen,String name,double x,double y,int button){
        return route(screen,x,y,button,(a,b)->clickMethod(screen,name,double.class,double.class,int.class).invoke(screen,(double)a,(double)b,button));
    }
    public static boolean event(Object screen,String name,Object event,boolean twice){
        if(forwarding||failed)return false;
        try{
            Class<?> ec=event.getClass();
            List<Field> xy=fields(ec,double.class);
            double x=xy.get(0).getDouble(event),y=xy.get(1).getDouble(event);
            Field info=fields(ec,null).stream().filter(f->!f.getType().isPrimitive()).findFirst().get();
            Object data=info.get(event);
            // 26.4 uses one-based buttons. Keep the original event data for Minecraft.
            int button;
            try {
                button=(Boolean)ec.getMethod("isLeftMouse").invoke(event)?0:1;
            } catch(NoSuchMethodException legacy) {
                button=fields(data.getClass(),int.class).get(0).getInt(data)==primaryCode(ec)?0:1;
            }
            return route(screen,x,y,button,(a,b)->{
                Object moved=ec.getConstructor(double.class,double.class,info.getType()).newInstance((double)a,(double)b,data);
                clickMethod(screen,name,ec,boolean.class).invoke(screen,moved,twice);
            });
        }catch(Throwable t){fail(t);return false;}
    }
}
