using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

public class EdgeRuntimeProbe {
    [STAThread]
    public static int Main(string[] args) {
        if (args.Length != 3) return 3;
        string html=Path.GetFullPath(args[0]), profile=Path.GetFullPath(args[1]), output=Path.GetFullPath(args[2]);
        Directory.CreateDirectory(profile); Directory.CreateDirectory(output);
        Application.EnableVisualStyles();
        Form form=new Form();
        form.Text="Living Canvas isolated Edge runtime check";
        form.StartPosition=FormStartPosition.Manual;
        form.Location=new Point(-16000,-16000);
        form.ClientSize=new Size(1280,720);
        form.ShowInTaskbar=false;
        var view=new WebView2();
        view.Dock=DockStyle.Fill;
        form.Controls.Add(view);
        int exit=1;
        var timer=new Timer();timer.Interval=24000;timer.Tick+=(s,e)=>{timer.Stop();Console.WriteLine("Timeout during runtime initialization or navigation");form.Close();};timer.Start();
        form.Shown += async (s,e)=>{
            try{
                var opts=new CoreWebView2EnvironmentOptions();
                opts.AdditionalBrowserArguments="--no-first-run --disable-background-networking --disable-crashpad-for-testing --disable-breakpad --disable-crash-reporter --no-sandbox --disable-gpu-sandbox --use-gl=angle --use-angle=d3d11";
                var env=await CoreWebView2Environment.CreateAsync(null,profile,opts);
                Console.WriteLine("Engine "+env.BrowserVersionString);
                await view.EnsureCoreWebView2Async(env);
                var core=view.CoreWebView2;
                core.NavigationCompleted+=async(sender,nav)=>{
                    try{
                        Console.WriteLine("Navigation "+nav.IsSuccess+" "+nav.WebErrorStatus);
                        await Task.Delay(3500);
                        string facts=await core.ExecuteScriptAsync(@"(function(){const g=document.querySelector('canvas')?.getContext('webgl2');const e=g?.getExtension('WEBGL_debug_renderer_info');return {ua:navigator.userAgent,gpu:e&&g.getParameter(e.UNMASKED_RENDERER_WEBGL),metrics:window.livingCanvas?.getMetrics()||null};})()");
                        Console.WriteLine(facts);
                        File.WriteAllText(Path.Combine(output,"webview2-probe.json"),facts);
                        using (var stream=File.Create(Path.Combine(output,"webview2-probe.png"))) await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,stream);
                        exit=0;
                    }catch(Exception err){Console.WriteLine(err.ToString());}
                    finally{form.Close();}
                };
                core.Navigate(new Uri(html).AbsoluteUri);
            }catch(Exception ex){Console.WriteLine(ex.ToString());form.Close();}
        };
        Application.Run(form);return exit;
    }
}
