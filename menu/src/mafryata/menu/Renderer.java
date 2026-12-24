package mafryata.menu;

import java.awt.*;
import java.awt.image.BufferedImage;
import javax.imageio.ImageIO;
import java.io.*;
import java.nio.file.*;
import java.util.*;
import static mafryata.menu.Layout.*;

abstract class Renderer {
    static String title="";
    abstract void paint(Object graphics,Layout layout,int mx,int my)throws Exception;
    static Renderer create(Object screen,Object g)throws Exception {
        ClassLoader cl=screen.getClass().getClassLoader();
        if(g==null || Menu.version.matches("1[.]16([.].*)?"))return new Legacy(cl);
        return new Modern(cl,g.getClass());
    }
    static InputStream resource(String path)throws IOException {
        InputStream stream=Renderer.class.getResourceAsStream("/"+path);
        if(stream==null)throw new FileNotFoundException(path);
        return stream;
    }
    static BufferedImage atlas()throws IOException {
        BufferedImage bg=null;
        File custom=Menu.mode.resolveSibling("background.jpg").toFile();
        if(Boolean.getBoolean("mafryata.custom") && custom.isFile()) {
            try { bg=ImageIO.read(custom); }catch(IOException ignored){}
        }
        if(bg==null)try(InputStream in=resource("winter.jpg")){bg=ImageIO.read(in);}
        BufferedImage atlas=new BufferedImage(W,H,BufferedImage.TYPE_INT_ARGB);
        Graphics2D g=atlas.createGraphics();
        try(InputStream in=resource("controls.png")){
            g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BILINEAR);
            double k=Math.max((double)W/bg.getWidth(),(double)BG/bg.getHeight());
            int w=(int)Math.ceil(bg.getWidth()*k),h=(int)Math.ceil(bg.getHeight()*k);
            g.setClip(0,0,W,BG);
            g.drawImage(bg,(W-w)/2,(BG-h)/2,w,h,null);
            g.setPaint(new GradientPaint(0,0,new Color(9,6,28,127),W*.55f,0,new Color(9,6,28,0)));
            g.fillRect(0,0,W,BG);
            g.setClip(null);
            g.drawImage(ImageIO.read(in),0,CONTROLS,null);
        }finally{g.dispose();}
        return atlas;
    }
}
