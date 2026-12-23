# Generates the original illustrated, fictional-data LiveScore walkthrough.
# Run with Windows PowerShell 5.1; no third-party packages or network needed.
param([switch]$Avi)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
Add-Type -ReferencedAssemblies System.Drawing -TypeDefinition @"
using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Text;
using System.Drawing.Imaging;
using System.IO;
using System.Text;
using System.Runtime.InteropServices;

public static class Walkthrough {
 const int W=1280,H=720;
 static Color Cl(string h){return ColorTranslator.FromHtml(h);}
 static Graphics G;
 const string Green="#22664d", Ink="#202c29", Muted="#65716c", Back="#f5f4ef", Line="#d9dfd6", Paper="#ffffff", Surface="#edf1eb";
 static void Fill(string c,float x,float y,float w,float h){using(var b=new SolidBrush(Cl(c)))G.FillRectangle(b,x,y,w,h);}
 static GraphicsPath Round(float x,float y,float w,float h,float r){var p=new GraphicsPath();float d=r*2;p.AddArc(x,y,d,d,180,90);p.AddArc(x+w-d,y,d,d,270,90);p.AddArc(x+w-d,y+h-d,d,d,0,90);p.AddArc(x,y+h-d,d,d,90,90);p.CloseFigure();return p;}
 static void Card(string c,float x,float y,float w,float h,float r,string stroke=null){using(var p=Round(x,y,w,h,r)){using(var b=new SolidBrush(Cl(c)))G.FillPath(b,p);if(stroke!=null)using(var pn=new Pen(Cl(stroke),1.4f))G.DrawPath(pn,p);}}
 static void Text(string s,float x,float y,float size,string c,bool bold=false){using(var f=new Font("Segoe UI",size,bold?FontStyle.Bold:FontStyle.Regular,GraphicsUnit.Pixel))using(var b=new SolidBrush(Cl(c)))G.DrawString(s,f,b,x,y,StringFormat.GenericTypographic);}
 static void Stroke(string c,float x1,float y1,float x2,float y2,float thickness=1){using(var p=new Pen(Cl(c),thickness)){p.StartCap=LineCap.Round;p.EndCap=LineCap.Round;G.DrawLine(p,x1,y1,x2,y2);}}
 static void Circle(string c,float x,float y,float d){using(var b=new SolidBrush(Cl(c)))G.FillEllipse(b,x,y,d,d);}
 static void Label(string s,float x,float y){Text(s,x,y,14,Green,true);}
 static void Btn(string s,float x,float y,float w,string fg,string bg,string edge){Card(bg,x,y,w,30,6,edge);Text(s,x+10,y+6,13,fg,true);}
 static void Icon(string type,float x,float y,string c){
  if(type=="switch"){Stroke(c,x,y+4,x+17,y+4,1.8f);Stroke(c,x+13,y,x+17,y+4,1.8f);Stroke(c,x+13,y+8,x+17,y+4,1.8f);Stroke(c,x+17,y+13,x,y+13,1.8f);Stroke(c,x+4,y+9,x,y+13,1.8f);Stroke(c,x+4,y+17,x,y+13,1.8f);}
  if(type=="more"){for(int i=0;i<3;i++)Circle(c,x+i*7,y+7,3);}
  if(type=="chevron"){Stroke(c,x,y,x+7,y+7,1.7f);Stroke(c,x+7,y+7,x,y+14,1.7f);}
  if(type=="grip"){for(int i=0;i<3;i++)for(int j=0;j<2;j++)Circle(c,x+j*7,y+i*7,3);}
 }
 static void Browser(){
  Card("#dfe4db",569,159,651,491,18);
  Card(Paper,560,151,650,490,18,Line);
  Card("#e9ede7",561,152,648,54,17);Fill("#e9ede7",561,181,648,25);
  Circle("#cf7770",580,173,10);Circle("#cfb16b",597,173,10);Circle("#80ad8d",614,173,10);
  Card(Paper,651,162,462,31,8,Line);Text("workspace.example / planning",666,169,14,Muted);
  Stroke(Line,560,205,1210,205);
  Text("PROJECT NOTES",592,237,13,Green,true);
  Text("Friday planning",592,263,31,Ink,true);
  Text("Priorities for the week ahead",592,309,17,Muted);
  Stroke(Line,592,346,1167,346);
  string[] tasks={"Review project timeline","Consolidate feedback","Prepare the next steps","Share the updated brief"};
  for(int i=0;i<4;i++){
   int yy=368+i*43;
   Card(i<2?Green:Paper,594,yy,19,19,4,i<2?null:Line);
   if(i<2){Stroke(Paper,599,378+i*43,602,381+i*43,2);Stroke(Paper,602,381+i*43,609,373+i*43,2);}
   Text(tasks[i],624,yy-1,17,i<2?Muted:Ink);
  }
  Stroke(Line,592,548,1168,548);Fill("#e9ede7",592,571,340,6);Fill("#e9ede7",592,591,240,6);
 }
 static void WidgetBase(float x,float y,float w,float h,bool light,string phase,string age){
  string bg=light?"#fbfbf7":"#172124",edge=light?"#cbd7ce":"#34433f",fg=light?Ink:"#f4f6f1",muted=light?Muted:"#a6b4ad",accent=light?Green:"#a7d9b9";
  Card("#d4ddd1",x+5,y+6,w,h,13);Card(bg,x,y,w,h,13,edge);
  Icon("grip",x+13,y+17,muted);Circle(accent,x+40,y+21,8);Text("SAMPLE / "+phase,x+52,y+16,12,accent,true);
  Text(age,x+w-117,y+17,12,muted);Icon("switch",x+w-67,y+14,muted);Icon("more",x+w-35,y+14,muted);
 }
 static void Compact(float x,float y,bool after,bool light,bool upcoming=false){
  const float w=340,h=126;
  WidgetBase(x,y,w,h,light,upcoming?"UPCOMING":"LIVE","now");
  string fg=light?Ink:"#f4f6f1",muted=light?Muted:"#a6b4ad",accent=light?Green:"#a7d9b9";
  Text(upcoming?"South Africa vs England, 2nd ODI":"India vs Australia, 3rd T20I",x+39,y+39,14,muted);
  Text(upcoming?"Match tomorrow":after?"IND 146/3 (16.3)":"IND 142/3 (16.2)",x+39,y+59,25,fg,true);
  Text(upcoming?"Preview only":after?"India needs 24 from 21 balls":"India needs 28 from 22 balls",x+39,y+96,13,accent);
  Icon("chevron",x+w-28,y+65,muted);
 }
 static void Expanded(float x,float y){
  const float w=381,h=321;
  WidgetBase(x,y,w,h,false,"LIVE","now");
  const string fg="#f4f6f1",muted="#a6b4ad",accent="#a7d9b9";
  Text("India vs Australia, 3rd T20I",x+18,y+44,18,fg,true);
  Text("AUS",x+19,y+91,16,muted,true);Text("169/7 (20)",x+250,y+86,22,fg,true);
  Stroke("#35433e",x+18,y+117,x+w-18,y+117);
  Text("IND",x+19,y+132,16,accent,true);Text("146/3 (16.3)",x+228,y+126,25,fg,true);
  Card("#23332b",x+17,y+168,w-34,35,7);Text("India needs 24 from 21 balls",x+29,y+176,15,accent,true);
  Text("AT THE CREASE",x+18,y+215,11,muted,true);Text("Batter A* 58 (37)  /  Batter B 23 (18)",x+18,y+233,14,fg);
  Text("BOWLING",x+18,y+259,11,muted,true);Text("Bowler A 1/28 (3.3)",x+18,y+277,14,fg);
  Btn("Follow match",x+253,y+278,111,accent,"#172124",accent);
 }
 static void Picker(float x,float y){
  const float w=366,h=319;
  WidgetBase(x,y,w,h,false,"LIVE","now");
  Text("India vs Australia, 3rd T20I",x+19,y+47,14,"#a6b4ad");
  Text("IND 146/3 (16.3)",x+19,y+69,24,"#f4f6f1",true);
  Stroke("#35433e",x,y+112,x+w,y+112);
  Text("Matches",x+18,y+125,15,"#f4f6f1",true);Text("x",x+w-26,y+125,15,"#a6b4ad");
  Card("#23332b",x+18,y+150,w-36,34,7,"#35433e");Text("Find a team or match",x+29,y+158,13,"#a6b4ad");
  Text("LIVE",x+18,y+196,11,"#a7d9b9",true);
  Text("India vs Australia",x+18,y+217,15,"#a7d9b9",true);
  Stroke("#35433e",x+18,y+244,x+w-18,y+244);
  Text("UPCOMING",x+18,y+253,11,"#a6b4ad",true);
  Card("#2a4236",x+13,y+274,w-26,33,6);Text("South Africa vs England",x+20,y+281,15,"#f4f6f1",true);
 }
 static void Cursor(float x,float y,bool click){if(click){Circle("#d5e8cc",x-12,y-12,28);}using(var p=new GraphicsPath()){p.AddPolygon(new[]{new PointF(x,y),new PointF(x+2,y+23),new PointF(x+8,y+16),new PointF(x+15,y+26),new PointF(x+20,y+22),new PointF(x+13,y+12),new PointF(x+24,y+11)});using(var b=new SolidBrush(Color.White))G.FillPath(b,p);using(var pen=new Pen(Cl("#273b32"),2))G.DrawPath(pen,p);}}
 static readonly string[] Titles={"Stay in\nyour flow.","One glance.\nNo extra tab.","Keep up with\nthe chase.","Expand for\ncontext.","Switch to the\nmatch you want.","Make it\nyour own.","Cricket,\nat a glance."};
 static readonly string[][] Captions={
  new[]{"Keep your work on screen.","The score stays nearby."},
  new[]{"A compact widget shows the","match, score and situation."},
  new[]{"It refreshes periodically.","The latest verified score is visible."},
  new[]{"See both innings and the players","when details are available."},
  new[]{"Search, select and follow","the match that matters to you."},
  new[]{"Move the widget, choose a theme","or temporarily hide it."},
  new[]{"LiveScore is a lightweight","Chrome extension built for focus."}
 };
 static Bitmap Render(int scene,int sub){
  var bm=new Bitmap(W,H,PixelFormat.Format24bppRgb);
  G=Graphics.FromImage(bm);G.SmoothingMode=SmoothingMode.AntiAlias;G.TextRenderingHint=TextRenderingHint.AntiAliasGridFit;G.Clear(Cl(Back));
  // Header, brand mark and sample notice.
  Card(Green,64,46,43,43,11);Stroke(Paper,75,80,94,58,5);Circle(Paper,89,58,6);Text("LiveScore",119,48,31,Ink,true);Text(".",270,47,31,Green,true);
  Card("#e4ebdf",957,48,251,34,17);Circle(Green,972,61,8);Text("FICTIONAL MATCH DATA",990,58,13,Green,true);
  Stroke(Line,64,111,1210,111);
  Label(scene==0?"THE PROBLEM":scene==6?"THE PRODUCT":"THE WALKTHROUGH",64,186);
  var lines=Titles[scene].Split('\n');Text(lines[0],62,222,49,Ink,true);Text(lines[1],62,280,49,Ink,true);
  for(int i=0;i<Captions[scene].Length;i++)Text(Captions[scene][i],64,371+i*33,21,Muted);
  Browser();
  if(scene==1){Compact(854,496,false,false);if(sub>0)Cursor(1168,566,sub==2);}
  if(scene==2){Compact(854,496,true,false);if(sub>0)Cursor(1168,566,sub==2);}
  if(scene==3){Expanded(814,300);if(sub>0)Cursor(1168,566,sub==2);}
  if(scene==4){Picker(829,302);if(sub>0)Cursor(1013,581,sub==2);}
  if(scene==5){float x=sub==1?764:603;float y=sub==1?350:224;Compact(x,y,true,true,true);Cursor(x+17,y+16,sub==2);}
  if(scene==6){Compact(854,496,true,false);}
  if(scene==0&&sub>0){Compact(854,510,false,false);}
  // Low-key footers and progress markers.
  for(int i=0;i<7;i++){Card(i<=scene?Green:"#dbe2d7",64+i*55,657,44,5,2);}
  Text((scene+1)+"/7",455,647,15,Muted,true);
  Text("Illustrated product walkthrough  /  No live feed",825,663,14,Muted);
  G.Dispose();return bm;
 }
  static readonly Color[] PaletteColors=CreatePalette();
 static readonly Dictionary<int,byte> ColorMap=new Dictionary<int,byte>();
 static Color[] CreatePalette(){
  var p=new List<Color>();
  foreach(string c in new[]{"#f5f4ef","#22664d","#202c29","#65716c","#d9dfd6","#ffffff","#edf1eb","#dfe4db","#e9ede7","#cf7770","#cfb16b","#80ad8d","#d4ddd1","#fbfbf7","#172124","#cbd7ce","#34433f","#f4f6f1","#a6b4ad","#a7d9b9","#35433e","#23332b","#2a4236","#d5e8cc","#273b32","#e4ebdf","#dbe2d7"})p.Add(Cl(c));
  for(int r=0;r<6;r++)for(int g=0;g<6;g++)for(int b=0;b<6;b++)p.Add(Color.FromArgb(r*51,g*51,b*51));
  while(p.Count<256){int v=(p.Count-243)*20;p.Add(Color.FromArgb(v,v,v));}
  return p.ToArray();
 }
 static byte PaletteIndex(int r,int g,int b){
  int key=(r<<16)|(g<<8)|b;byte ix;
  if(ColorMap.TryGetValue(key,out ix))return ix;
  int best=Int32.MaxValue;for(int i=0;i<PaletteColors.Length;i++){
   Color c=PaletteColors[i];int rd=r-c.R,gd=g-c.G,bd=b-c.B,d=rd*rd+gd*gd+bd*bd;
   if(d<best){ix=(byte)i;best=d;if(d==0)break;}
  }
  ColorMap[key]=ix;return ix;
 }
 static Bitmap Quantize(Bitmap bm){
  var result=new Bitmap(W,H,PixelFormat.Format8bppIndexed);
  var p=result.Palette;for(int i=0;i<PaletteColors.Length;i++)p.Entries[i]=PaletteColors[i];result.Palette=p;
  var rect=new Rectangle(0,0,W,H);
  BitmapData src=bm.LockBits(rect,ImageLockMode.ReadOnly,PixelFormat.Format24bppRgb);
  BitmapData dst=result.LockBits(rect,ImageLockMode.WriteOnly,PixelFormat.Format8bppIndexed);
  try{
   byte[] s=new byte[src.Stride],d=new byte[dst.Stride];
   for(int y=0;y<H;y++){
    Marshal.Copy(IntPtr.Add(src.Scan0,y*src.Stride),s,0,s.Length);
    for(int x=0;x<W;x++)d[x]=PaletteIndex(s[x*3+2],s[x*3+1],s[x*3]);
    Marshal.Copy(d,0,IntPtr.Add(dst.Scan0,y*dst.Stride),d.Length);
   }
  }finally{bm.UnlockBits(src);result.UnlockBits(dst);}
  return result;
 }
 static byte[] Enc(Bitmap bm,ImageFormat type){using(var m=new MemoryStream()){using(var indexed=Quantize(bm)){indexed.Save(m,type);}return m.ToArray();}}
 static byte[] Jpeg(Bitmap bm){using(var m=new MemoryStream()){var codec=Array.Find(ImageCodecInfo.GetImageEncoders(),c=>c.MimeType=="image/jpeg");using(var p=new EncoderParameters(1)){p.Param[0]=new EncoderParameter(System.Drawing.Imaging.Encoder.Quality,68L);bm.Save(m,codec,p);}return m.ToArray();}}
 static void Bytes(BinaryWriter bw,byte[] d,int a,int n){bw.Write(d,a,n);}
 // Append a full image data block from a single GDI+ GIF, preserving its palette as local.
 static void GifFrame(BinaryWriter bw,byte[] raw,int delay,bool first){
  int packed=raw[10],colors=(packed&128)!=0?3*(1<<((packed&7)+1)):0;
  int i=13+colors;
  while(i<raw.Length&&raw[i]==0x21){i+=2;while(raw[i]!=0){i+=raw[i]+1;}i++;}
  if(i>=raw.Length||raw[i]!=0x2c)throw new Exception("GIF frame has no image descriptor");
  if(first){bw.Write(Encoding.ASCII.GetBytes("GIF89a"));Bytes(bw,raw,6,7);if(colors>0)Bytes(bw,raw,13,colors);}
  bw.Write(new byte[]{0x21,0xf9,4,0x04,(byte)delay,(byte)(delay>>8),0,0});
  // Set a local palette if source image does not already carry one.
  Bytes(bw,raw,i,9);
  int local=raw[i+9],p=i+10;
  if((local&128)!=0){bw.Write((byte)local);int bytes=3*(1<<((local&7)+1));Bytes(bw,raw,p,bytes);p+=bytes;}
  else if(colors>0){bw.Write((byte)((local&0x78)|128|(packed&7)));Bytes(bw,raw,13,colors);}
  else{bw.Write((byte)local);}
  int end=p+1;
  while(raw[end]!=0)end+=raw[end]+1;
  Bytes(bw,raw,p,end-p+1);
 }
 static void Four(BinaryWriter b,string s){b.Write(Encoding.ASCII.GetBytes(s));}
 static long Start(BinaryWriter b,string name){Four(b,name);long p=b.BaseStream.Position;b.Write((int)0);return p;}
 static void End(BinaryWriter b,long p){long e=b.BaseStream.Position;int len=(int)(e-p-4);b.BaseStream.Position=p;b.Write(len);b.BaseStream.Position=e;if((len&1)!=0)b.Write((byte)0);}
 static void Avi(string file,List<byte[]> frames,int rate){
  int n=frames.Count,max=0;foreach(var fr in frames)max=Math.Max(max,fr.Length);
  using(var b=new BinaryWriter(File.Create(file))){
   long riff=Start(b,"RIFF");Four(b,"AVI ");long hdrl=Start(b,"LIST");Four(b,"hdrl");
   long avih=Start(b,"avih");b.Write(1000000/rate);b.Write(max*rate);b.Write(0);b.Write(0x10);b.Write(n);b.Write(0);b.Write(1);b.Write(max);b.Write(W);b.Write(H);for(int j=0;j<4;j++)b.Write(0);End(b,avih);
   long strl=Start(b,"LIST");Four(b,"strl");long strh=Start(b,"strh");Four(b,"vids");Four(b,"MJPG");b.Write(0);b.Write((short)0);b.Write((short)0);b.Write(0);b.Write(1);b.Write(rate);b.Write(0);b.Write(n);b.Write(max);b.Write(-1);b.Write(0);b.Write((short)0);b.Write((short)0);b.Write((short)W);b.Write((short)H);End(b,strh);
   long strf=Start(b,"strf");b.Write(40);b.Write(W);b.Write(H);b.Write((short)1);b.Write((short)24);Four(b,"MJPG");b.Write(W*H*3);for(int j=0;j<4;j++)b.Write(0);End(b,strf);End(b,strl);End(b,hdrl);
   long movi=Start(b,"LIST");long origin=b.BaseStream.Position;Four(b,"movi");var offsets=new List<int>();
   foreach(var f in frames){offsets.Add((int)(b.BaseStream.Position-origin));long c=Start(b,"00dc");b.Write(f);End(b,c);}End(b,movi);
   long idx=Start(b,"idx1");for(int j=0;j<n;j++){Four(b,"00dc");b.Write(0x10);b.Write(offsets[j]);b.Write(frames[j].Length);}End(b,idx);End(b,riff);
  }
 }
 public static void Make(string media,string localAvi){
  Directory.CreateDirectory(media);
  string gif=Path.Combine(media,"livescore-walkthrough.gif");
  List<byte[]> frames=new List<byte[]>();
  using(var bw=new BinaryWriter(File.Create(gif))){
   bool first=true;
   for(int s=0;s<7;s++){
    int[] phases=(s==0||s==6)?new[]{0}:new[]{0,1,2};
    foreach(int sub in phases){
     int delay=sub==0? (phases.Length==1?230:185):sub==1?20:35;
     using(var bm=Render(s,sub)){
      GifFrame(bw,Enc(bm,ImageFormat.Gif),delay,first);first=false;
      if(s==3&&sub==0)bm.Save(Path.Combine(media,"livescore-poster.png"),ImageFormat.Png);
      if(localAvi!=null){byte[] jpg=Jpeg(bm);for(int j=0;j<Math.Max(1,(int)Math.Round(delay/25.0));j++)frames.Add(jpg);}
     }
    }
   }
   bw.Write((byte)0x3b);
  }
  if(localAvi!=null){Directory.CreateDirectory(Path.GetDirectoryName(localAvi));Avi(localAvi,frames,4);}
  using(var img=Image.FromFile(gif)){Console.WriteLine("GIF: "+img.Width+"x"+img.Height+" / "+img.GetFrameCount(FrameDimension.Time)+" frames / "+new FileInfo(gif).Length+" bytes");}
 }
}
"@
$root=Split-Path -Parent $PSScriptRoot
$dest=Join-Path $root 'docs\media'
$aviDest=$null;if($Avi){$aviDest=Join-Path $root 'dist\livescore-walkthrough.avi'}
[Walkthrough]::Make($dest,$aviDest)
Get-ChildItem -LiteralPath $dest -File | Select-Object Name,Length
if($Avi){Get-Item -LiteralPath $aviDest | Select-Object Name,Length}
