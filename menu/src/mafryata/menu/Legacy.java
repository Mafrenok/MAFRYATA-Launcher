package mafryata.menu;

import java.awt.image.BufferedImage;
import java.lang.reflect.Method;
import java.nio.ByteBuffer;
import java.util.*;
import static mafryata.menu.Layout.*;

/** LWJGL 2 and the compatibility context used through 1.16.5. */
final class Legacy extends Renderer {
    private final Class<?> gl;
    private final Map<String,Method> calls=new HashMap<>();
    private int texture;
    Legacy(ClassLoader loader)throws Exception {gl=Class.forName("org.lwjgl.opengl.GL11",true,loader);}
    private Object call(String name,Object... args)throws Exception{
        Method fn=calls.get(name);
        if(fn==null){
            Class<?>[] types=new Class<?>[args.length];
            for(int i=0;i<args.length;i++)types[i]=args[i] instanceof Integer?int.class:args[i] instanceof Float?float.class:ByteBuffer.class;
            fn=gl.getMethod("gl"+name,types);
            calls.put(name,fn);
        }
        return fn.invoke(null,args);
    }
    private void point(float x,float y,float u,float v)throws Exception{
        call("TexCoord2f",u/W,v/H);call("Vertex2f",x,y);
    }
    void paint(Object graphics,Layout l,int mx,int my)throws Exception {
        call("PushAttrib",0xfffff);
        try{
            call("Disable",2929);call("Disable",2896);call("Disable",2884);call("Disable",3008);
            call("Enable",3553);call("Enable",3042);call("BlendFunc",770,771);
            call("Color4f",1f,1f,1f,1f);
            if(texture==0){
                BufferedImage img=atlas();
                ByteBuffer buf=ByteBuffer.allocateDirect(W*H*4);
                for(int y=0;y<H;y++)for(int x=0;x<W;x++){
                    int rgba=img.getRGB(x,y);
                    buf.put((byte)(rgba>>16)).put((byte)(rgba>>8)).put((byte)rgba).put((byte)(rgba>>24));
                }
                buf.flip();
                texture=(Integer)call("GenTextures");call("BindTexture",3553,texture);
                call("TexParameteri",3553,10241,9729);call("TexParameteri",3553,10240,9729);
                call("TexImage2D",3553,0,6408,W,H,0,6408,5121,buf);
            }else call("BindTexture",3553,texture);
            call("Begin",7);
            try{
                for(Rect r:l.parts){
                    int u=r.sourceX(mx,my);
                    point(r.x,r.y,u,r.v);point(r.x+r.w,r.y,u+r.sw,r.v);
                    point(r.x+r.w,r.y+r.h,u+r.sw,r.v+r.sh);point(r.x,r.y+r.h,u,r.v+r.sh);
                }
            }finally{call("End");}
        }finally{call("PopAttrib");}
    }
}
