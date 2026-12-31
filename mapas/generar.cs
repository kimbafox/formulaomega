using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.IO;
using System.Collections.Generic;
public class Tracks {
static void Track(string id,string data){
var p=new List<PointF>();
foreach(var pair in data.Split(' ')){
var a=pair.Split(',');
p.Add(new PointF(int.Parse(a[0])*16,int.Parse(a[1])*16));
}
for(int k=0;k<4;k++){
var q=new List<PointF>();
for(int i=0;i<p.Count;i++){
var a=p[i];var b=p[(i+1)%p.Count];
float t=Math.Min(.25f,(float)(90/Math.Pow(2,k)/Math.Sqrt(Math.Pow(a.X-b.X,2)+Math.Pow(a.Y-b.Y,2))));
q.Add(new PointF(a.X+(b.X-a.X)*t,a.Y+(b.Y-a.Y)*t));
q.Add(new PointF(b.X+(a.X-b.X)*t,b.Y+(a.Y-b.Y)*t));
}
p=q;
}
var path=new GraphicsPath();path.AddPolygon(p.ToArray());
var dir="mapas/"+id+"/";Directory.CreateDirectory(dir);
var lines=new List<string>{"x,y"};
foreach(var pt in p)lines.Add(Math.Round(pt.X)+","+Math.Round(pt.Y));
File.WriteAllLines(dir+"ruta.csv",lines);
using(var bmp=new Bitmap(3200,1800))
using(var g=Graphics.FromImage(bmp)){
g.SmoothingMode=SmoothingMode.AntiAlias;
g.Clear(Color.FromArgb(54,119,78));
var rnd=new Random(id.Length*21 + id[0]);
for(int i=0;i<180;i++)g.FillEllipse(new SolidBrush(Color.FromArgb(9,14,57,42)),rnd.Next(-300,3200),rnd.Next(-300,1800),340,340);
for(int i=0;i<500;i++){
int x=rnd.Next(3200),y=rnd.Next(1800),r=rnd.Next(12,39);
g.FillEllipse(Brushes.DarkSlateGray,x+6,y+9,r*2,r*2);
g.FillEllipse(new SolidBrush(Color.FromArgb(28,88,59)),x,y,r*2,r*2);
g.FillEllipse(new SolidBrush(Color.FromArgb(66,139,78)),x+3,y+2,r*1.5f,r*1.5f);
}
Action<int,string> stroke=(w,c)=>{using(var pen=new Pen(ColorTranslator.FromHtml(c),w)){pen.LineJoin=LineJoin.Round;g.DrawPath(pen,path);}};
stroke(158,"#407e59");stroke(128,"#b8ae91");stroke(112,"#f2ede3");
using(var pen=new Pen(Color.FromArgb(210,51,47),112)){pen.DashPattern=new float[]{.32f,.32f};g.DrawPath(pen,path);}
stroke(96,"#262b33");stroke(90,"#eee9dd");stroke(84,"#424750");
stroke(62,"#3f444c");
g.TranslateTransform(p[0].X,p[0].Y);
g.RotateTransform((float)(Math.Atan2(p[1].Y-p[0].Y,p[1].X-p[0].X)*180/Math.PI));
for(int x=0;x<3;x++)for(int y=0;y<10;y++)g.FillRectangle((x+y)%2==0?Brushes.White:Brushes.Black,x*9-13,y*9-45,9,9);
g.ResetTransform();
bmp.Save(dir+"mapa.png",System.Drawing.Imaging.ImageFormat.Png);
g.Clear(Color.Black);stroke(84,"#ffffff");bmp.Save(dir+"mascara.png",System.Drawing.Imaging.ImageFormat.Png);
}
}
public static void Run(){
Track("Rusia","150,80 188,52 179,39 148,58 151,68 134,78 126,77 130,64 108,62 80,29 49,25 46,56 22,47 11,62 11,86 49,80 49,55 69,49 82,59 79,79 139,85");
Track("China","49,96 154,96 165,86 158,74 148,75 150,85 88,85 83,70 108,74 91,46 104,34 150,41 151,29 130,22 78,30 84,19 74,12 65,21 39,85 16,88 12,96");
Track("Espana","112,85 187,85 187,63 178,62 178,44 155,32 148,42 164,52 170,75 105,32 84,61 84,74 63,74 31,52 67,52 76,33 22,31 10,51 19,65 37,73 38,85");
Track("Estados_Unidos","47,92 79,102 69,81 99,56 96,46 112,38 123,42 134,34 158,32 182,19 184,9 155,16 56,40 77,60 64,61 51,50 61,72 48,78 32,62 11,76");
Track("Canada","123,47 161,63 176,78 190,76 177,90 155,92 148,86 131,90 114,79 106,87 77,70 58,50 60,42 40,28 13,22 14,11 44,14 80,25 122,42");
Track("Italia","116,96 174,96 190,83 185,74 111,74 100,69 94,70 54,40 37,12 11,15 25,49 30,51 36,88 45,97 68,97 75,91 80,96");
}}

