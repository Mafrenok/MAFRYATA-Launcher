package mafryata.menu;

import java.lang.instrument.*;
import java.security.ProtectionDomain;
import java.nio.charset.StandardCharsets;
import org.objectweb.asm.*;
import static org.objectweb.asm.Opcodes.*;

/** Local client extension. Only the game's own title screen qualifies. */
public final class Agent implements ClassFileTransformer {
    private static final String UI = "mafryata/menu/Menu";
    public static void premain(String version, Instrumentation inst) {
        try {
            Menu.version = version;
            inst.addTransformer(new Agent());
        } catch (Throwable t) { System.err.println("[Mafryata] " + t); }
    }
    static boolean contains(byte[] data, String key) {
        byte[] word=key.getBytes(StandardCharsets.US_ASCII);
        outer: for (int i=0;i<=data.length-word.length;i++) {
            if(data[i]!=word[0]) continue;
            for(int j=1;j<word.length;j++) if(data[i+j]!=word[j])continue outer;
            return true;
        }
        return false;
    }
    @Override public byte[] transform(ClassLoader loader, String name, Class<?> type,
                                       ProtectionDomain domain, byte[] data) {
        if (name==null || loader==null || name.contains("$") ||
            (name.indexOf('/')>=0 && !name.startsWith("net/minecraft/")) ||
            data.length<2500 || !contains(data,"menu.singleplayer") ||
            !contains(data,"menu.multiplayer") || !contains(data,"menu.options")) return null;
        try {
            final ClassReader cr=new ClassReader(data);
            final String[] pair=new String[4];
            final int[] highest={0};
            cr.accept(new ClassVisitor(ASM9){
                public MethodVisitor visitMethod(int a,String n,String d,String sig,String[] ex) {
                    if((a&(ACC_STATIC|ACC_PRIVATE|ACC_SYNTHETIC|ACC_ABSTRACT))!=0)return null;
                    if(d.equals("(III)V") || d.equals("(DDI)Z") ||
                        (d.startsWith("(L")&&d.endsWith(";Z)Z"))) {pair[2]=n;pair[3]=d;}
                    if(d.equals("(IIF)V") || (d.startsWith("(L")&&d.endsWith(";IIF)V")) ||
                        n.equals("extractRenderState") && d.endsWith("GuiGraphicsExtractor;)V")) {
                        return new MethodVisitor(ASM9){
                            int score=0;
                            public void visitMethodInsn(int op,String owner,String method,String desc,boolean itf){
                                score++;
                            }
                            public void visitEnd(){
                                if(score>highest[0]){highest[0]=score;pair[0]=n;pair[1]=d;}
                            }
                        };
                    }
                    return null;
                }
            },ClassReader.SKIP_DEBUG|ClassReader.SKIP_FRAMES);
            if(pair[0]==null)return null;
            final boolean inherit=pair[2]==null;
            if(inherit){
                if(!pair[1].equals("(IIF)V") || !cr.getClassName().equals(name) || name.contains("/"))return null;
                // Early releases inherit the whole click handler from GuiScreen.
                pair[2]="a";pair[3]="(III)V";
            }
            ClassWriter cw=new ClassWriter(cr,ClassWriter.COMPUTE_MAXS);
            cr.accept(new ClassVisitor(ASM9,cw){
                @Override public MethodVisitor visitMethod(int a,String n,String d,String sig,String[] ex) {
                    boolean render=n.equals(pair[0])&&d.equals(pair[1]);
                    if(render){
                        // Keep the original frames intact. Some releases discard all locals at RETURN.
                        MethodVisitor method=super.visitMethod(a,n,d,sig,ex);
                        method.visitCode();
                        method.visitVarInsn(ALOAD,0);
                        boolean legacy=d.equals("(IIF)V");
                        boolean coords=d.endsWith("IIF)V");
                        int first=legacy?1:2;
                        if(legacy)method.visitInsn(ACONST_NULL);else method.visitVarInsn(ALOAD,1);
                        if(coords){method.visitVarInsn(ILOAD,first);method.visitVarInsn(ILOAD,first+1);}
                        else {method.visitInsn(ICONST_M1);method.visitInsn(ICONST_M1);}
                        method.visitMethodInsn(INVOKESTATIC,UI,"draw","(Ljava/lang/Object;Ljava/lang/Object;II)Z",false);
                        Label vanilla=new Label();
                        method.visitJumpInsn(IFEQ,vanilla);
                        method.visitInsn(RETURN);
                        method.visitLabel(vanilla);
                        if(cr.readUnsignedShort(6)>=50)method.visitFrame(F_SAME,0,null,0,null);
                        method.visitVarInsn(ALOAD,0);
                        if(!legacy)method.visitVarInsn(ALOAD,1);
                        if(coords){
                            method.visitVarInsn(ILOAD,first);method.visitVarInsn(ILOAD,first+1);
                            method.visitVarInsn(FLOAD,first+2);
                        }
                        method.visitMethodInsn(INVOKESPECIAL,name,"mafryata$original",d,false);
                        method.visitVarInsn(ALOAD,0);
                        if(legacy)method.visitInsn(ACONST_NULL);else method.visitVarInsn(ALOAD,1);
                        if(coords){method.visitVarInsn(ILOAD,first);method.visitVarInsn(ILOAD,first+1);}
                        else {method.visitInsn(ICONST_M1);method.visitInsn(ICONST_M1);}
                        method.visitMethodInsn(INVOKESTATIC,UI,"switchBack","(Ljava/lang/Object;Ljava/lang/Object;II)V",false);
                        method.visitInsn(RETURN);
                        method.visitMaxs(5,5);method.visitEnd();
                        return super.visitMethod(ACC_PRIVATE|ACC_SYNTHETIC,"mafryata$original",d,sig,ex);
                    }
                    MethodVisitor out=super.visitMethod(a,n,d,sig,ex);
                    if(!(n.equals(pair[2])&&d.equals(pair[3])))return out;
                    return new MethodVisitor(ASM9,out){
                        @Override public void visitCode(){
                            super.visitCode();
                            {
                                mv.visitVarInsn(ALOAD,0);
                                mv.visitLdcInsn(n);
                                if(d.equals("(III)V")){
                                    mv.visitVarInsn(ILOAD,1);mv.visitVarInsn(ILOAD,2);mv.visitVarInsn(ILOAD,3);
                                    mv.visitMethodInsn(INVOKESTATIC,UI,"oldClick","(Ljava/lang/Object;Ljava/lang/String;III)Z",false);
                                }else if(d.equals("(DDI)Z")){
                                    mv.visitVarInsn(DLOAD,1);mv.visitVarInsn(DLOAD,3);mv.visitVarInsn(ILOAD,5);
                                    mv.visitMethodInsn(INVOKESTATIC,UI,"click","(Ljava/lang/Object;Ljava/lang/String;DDI)Z",false);
                                }else{
                                    mv.visitVarInsn(ALOAD,1);mv.visitVarInsn(ILOAD,2);
                                    mv.visitMethodInsn(INVOKESTATIC,UI,"event","(Ljava/lang/Object;Ljava/lang/String;Ljava/lang/Object;Z)Z",false);
                                }
                            }
                            Label next=new Label();mv.visitJumpInsn(IFEQ,next);
                            if(d.endsWith("Z")){mv.visitInsn(ICONST_1);mv.visitInsn(IRETURN);}
                            else mv.visitInsn(RETURN);
                            mv.visitLabel(next);
                            if(cr.readUnsignedShort(6)>=50)mv.visitFrame(F_SAME,0,null,0,null);
                        }
                    };
                }
                public void visitEnd(){
                    if(inherit){
                        MethodVisitor m=visitMethod(ACC_PUBLIC,pair[2],pair[3],null,null);
                        m.visitCode();m.visitVarInsn(ALOAD,0);
                        for(int i=1;i<=3;i++)m.visitVarInsn(ILOAD,i);
                        m.visitMethodInsn(INVOKESPECIAL,cr.getSuperName(),pair[2],pair[3],false);
                        m.visitInsn(RETURN);m.visitMaxs(4,4);m.visitEnd();
                    }
                    super.visitEnd();
                }
            },0);
            byte[] changed=cw.toByteArray();
            Renderer.title=name.replace('/','.');
            System.out.println("[Mafryata] "+name+" "+pair[0]+pair[1]+" "+pair[2]+pair[3]);
            return changed;
        } catch(Throwable t){System.err.println("[Mafryata] Original title retained: "+t);return null;}
    }
}
