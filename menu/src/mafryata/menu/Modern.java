package mafryata.menu;

import java.io.*;
import java.lang.reflect.*;
import java.nio.file.*;
import java.util.*;
import java.util.function.*;
import javax.imageio.ImageIO;
import static mafryata.menu.Layout.*;

/** Uses the game's texture manager and batched blits, including the RenderPearl backend. */
final class Modern extends Renderer {
    final ClassLoader loader;
    Object id,manager;
    Method blit,bind,enable,disable;
    Function<Object,Object> type;
    boolean normalized;

    Class<?> cls(String name)throws Exception {return Class.forName(name,false,loader);}
    static Method find(Class<?> host,Class<?> result,boolean stat,Class<?>...params)throws Exception {
        for(Method m:host.getMethods()){
            if(m.getReturnType()==result && Modifier.isStatic(m.getModifiers())==stat &&
                Arrays.equals(m.getParameterTypes(),params))return m;
        }
        throw new NoSuchMethodException(host.getName()+" "+Arrays.toString(params));
    }
    static String[] names()throws Exception{
        if(title.equals("net.minecraft.class_442"))
            return "net.minecraft.class_310 net.minecraft.class_1060 net.minecraft.class_1043 net.minecraft.class_2960 net.minecraft.class_1011 net.minecraft.class_1921 method_62277 net.minecraft.class_332".split(" ");
        if(title.indexOf('.')>=0)
            return ("net.minecraft.client.Minecraft net.minecraft.client.renderer.texture.TextureManager "+
                    "net.minecraft.client.renderer.texture.DynamicTexture net.minecraft.resources.ResourceLocation "+
                    "com.mojang.blaze3d.platform.NativeImage net.minecraft.client.renderer.RenderType guiTextured "+
                    "net.minecraft.client.gui.GuiComponent").split(" ");
        try(BufferedReader r=new BufferedReader(new InputStreamReader(resource("versions.txt"),"UTF-8"))){
            for(String line;(line=r.readLine())!=null;){
                String[] row=line.split(" ");
                if(row[0].equals(Menu.version)&&row[1].equals(title))return Arrays.copyOfRange(row,2,row.length);
            }
        }
        String extra=System.getProperty("mafryata.names","");
        if(extra.startsWith(title+" ")){
            String[] row=extra.split(" ");
            if(row.length==9)return Arrays.copyOfRange(row,1,9);
        }
        throw new ClassNotFoundException("Unknown title "+title);
    }
    Modern(ClassLoader cl,Class<?> graphics)throws Exception {
        loader=cl;
        String[] n=names();
        Class<?> mc=cls(n[0]),tm=cls(n[1]),loc;
        try{loc=cls(n[3]);}catch(ClassNotFoundException e){loc=cls("net.minecraft.resources.Identifier");}
        Constructor<?> make=loc.getDeclaredConstructor(String.class,String.class);
        make.setAccessible(true);id=make.newInstance("mafryata","title");
        Object game=find(mc,mc,true).invoke(null);
        manager=find(mc,tm,false).invoke(game);
        resolveBlit(graphics,loc,n);
        ByteArrayOutputStream out=new ByteArrayOutputStream();
        ImageIO.write(atlas(),"png",out);
        Object texture;
        Class<?> provider=null;
        try{provider=cls("net.minecraft.client.renderer.texture.Base64TextureProvider2d");}
        catch(ClassNotFoundException ignored){}
        if(provider!=null){
            texture=provider.getConstructor(String.class).newInstance(Base64.getEncoder().encodeToString(out.toByteArray()));
        }else{
            Class<?> ni=cls(n[4]), dt=cls(n[2]);
            Object pixels=find(ni,ni,true,InputStream.class).invoke(null,new ByteArrayInputStream(out.toByteArray()));
            try{texture=dt.getConstructor(ni).newInstance(pixels);}
            catch(NoSuchMethodException e){
                texture=dt.getConstructor(Supplier.class,ni).newInstance((Supplier<String>)()->"Mafryata",pixels);
            }
        }
        for(Method m:tm.getMethods()){
            Class<?>[] p=m.getParameterTypes();
            if(!Modifier.isStatic(m.getModifiers())&&p.length==2&&p[0]==loc&&
                p[1].isInstance(texture)&&m.getReturnType()==void.class){
                m.invoke(manager,id,texture);return;
            }
        }
        throw new NoSuchMethodException("register texture");
    }
    void resolveBlit(Class<?> gui,Class<?> loc,String[] n)throws Exception {
        Class<?> i=int.class,f=float.class;
        try{
            blit=find(gui,void.class,false,loc,i,i,i,i,f,f,f,f);
            normalized=true;return;
        }catch(NoSuchMethodException ignored){}
        try{
            blit=find(gui,void.class,false,loc,i,i,i,i,f,f,i,i,i,i);
            return;
        }catch(NoSuchMethodException ignored){}
        try{
            blit=find(gui,void.class,false,Function.class,loc,i,i,f,f,i,i,i,i,i,i);
            Class<?> rt=cls(n[5]);
            Method factory=null;
            for(String fn:new String[]{n[6],"guiTextured","method_62277"}){
                try{factory=rt.getMethod(fn,loc);break;}catch(NoSuchMethodException ignored){}
            }
            if(factory==null) {
                // A few remapped launchers expose a field instead of the Mojang name.
                for(Field field:rt.getDeclaredFields()){
                    if(Modifier.isStatic(field.getModifiers())&&field.getName().equals("GUI_TEXTURED")){
                        field.setAccessible(true);
                        @SuppressWarnings("unchecked") Function<Object,Object> value=(Function<Object,Object>)field.get(null);
                        type=value;return;
                    }
                }
                throw new IllegalStateException("No GUI render type");
            }
            final Method fn=factory;
            type=key->{try{return fn.invoke(null,key);}catch(Exception e){throw new IllegalStateException(e);}};
            return;
        }catch(NoSuchMethodException ignored){}
        blit=find(cls(n[7]),void.class,true,gui,i,i,i,i,f,f,i,i,i,i);
        Class<?> rs=cls("com.mojang.blaze3d.systems.RenderSystem");
        bind=rs.getMethod("setShaderTexture",i,loc);
        enable=rs.getMethod("enableBlend");disable=rs.getMethod("disableBlend");
    }
    void paint(Object g,Layout l,int mx,int my)throws Exception{
        if(bind!=null){bind.invoke(null,0,id);enable.invoke(null);}
        try{
            for(Rect r:l.parts){
                float u=r.sourceX(mx,my),v=r.v;
                if(normalized)blit.invoke(g,id,r.x,r.y,r.x+r.w,r.y+r.h,u/W,(u+r.sw)/W,v/H,(v+r.sh)/H);
                else if(type!=null)blit.invoke(g,type,id,r.x,r.y,u,v,r.w,r.h,r.sw,r.sh,W,H);
                else if(bind!=null)blit.invoke(null,g,r.x,r.y,r.w,r.h,u,v,r.sw,r.sh,W,H);
                else blit.invoke(g,id,r.x,r.y,r.w,r.h,u,v,r.sw,r.sh,W,H);
            }
        }finally{if(disable!=null)disable.invoke(null);}
    }
}
