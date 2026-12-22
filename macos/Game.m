#import <Cocoa/Cocoa.h>
#import <WebKit/WebKit.h>

@interface Game : NSObject <NSApplicationDelegate, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandlerWithReply>
@property (strong) NSWindow *window;
@property (strong) WKWebView *web;
@property BOOL verify;
@end

@implementation Game
- (BOOL)applicationShouldTerminateAfterLastWindowClosed:(NSApplication *)app { return YES; }

- (void)applicationDidFinishLaunching:(NSNotification *)note {
    self.verify=[NSProcessInfo.processInfo.arguments containsObject:@"--verify"];
    NSMenu *bar=[NSMenu new];
    NSMenuItem *item=[NSMenuItem new];
    [bar addItem:item];
    NSMenu *menu=[NSMenu new];
    [menu addItemWithTitle:@"关于手绘古代小城" action:@selector(orderFrontStandardAboutPanel:) keyEquivalent:@""];
    [menu addItemWithTitle:@"隐藏手绘古代小城" action:@selector(hide:) keyEquivalent:@"h"];
    [menu addItemWithTitle:@"退出手绘古代小城" action:@selector(terminate:) keyEquivalent:@"q"];
    item.submenu=menu;
    NSMenu *edit=[[NSMenu alloc] initWithTitle:@"编辑"];
    [edit addItemWithTitle:@"剪切" action:@selector(cut:) keyEquivalent:@"x"];
    [edit addItemWithTitle:@"复制" action:@selector(copy:) keyEquivalent:@"c"];
    [edit addItemWithTitle:@"粘贴" action:@selector(paste:) keyEquivalent:@"v"];
    [edit addItemWithTitle:@"全选" action:@selector(selectAll:) keyEquivalent:@"a"];
    NSMenuItem *editItem=[NSMenuItem new];
    editItem.submenu=edit;
    [bar addItem:editItem];
    NSApp.mainMenu=bar;
    NSRect frame=NSScreen.mainScreen.visibleFrame;
    NSRect area=NSMakeRect(0,0,MIN(1440,frame.size.width*.9),MIN(900,frame.size.height*.88));
    self.window=[[NSWindow alloc] initWithContentRect:area styleMask:NSWindowStyleMaskTitled|NSWindowStyleMaskClosable|NSWindowStyleMaskMiniaturizable|NSWindowStyleMaskResizable backing:NSBackingStoreBuffered defer:NO];
    self.window.title=@"手绘古代小城";
    self.window.releasedWhenClosed=NO;
    self.window.minSize=NSMakeSize(630,430);
    [self.window center];
    WKWebViewConfiguration *cfg=[WKWebViewConfiguration new];
    // The game starts silent. After the first gesture WKWebView can advance
    // the local playlist without requiring a new click for every track.
    cfg.mediaTypesRequiringUserActionForPlayback=WKAudiovisualMediaTypeNone;
    [cfg.userContentController addScriptMessageHandlerWithReply:self contentWorld:WKContentWorld.pageWorld name:@"exportTown"];
    if(self.verify)cfg.websiteDataStore=WKWebsiteDataStore.nonPersistentDataStore;
    self.web=[[WKWebView alloc] initWithFrame:area configuration:cfg];
    self.web.navigationDelegate=self;
    self.web.UIDelegate=self;
    self.window.contentView=self.web;
    NSURL *dir=[NSBundle.mainBundle.resourceURL URLByAppendingPathComponent:@"game" isDirectory:YES];
    [self.web loadFileURL:[dir URLByAppendingPathComponent:@"index.html"] allowingReadAccessToURL:dir];
    if(self.verify){
        self.window.alphaValue=0;
        [self.window orderBack:nil];
        dispatch_after(dispatch_time(DISPATCH_TIME_NOW,20*NSEC_PER_SEC),dispatch_get_main_queue(),^{exit(2);});
    }else{
        [self.window setFrameAutosaveName:@"BianheTownWindow"];
        [self.window makeKeyAndOrderFront:nil];
        [NSApp activateIgnoringOtherApps:YES];
    }
}
- (BOOL)isGameFrame:(WKFrameInfo *)frame {
    NSURL *game=[NSBundle.mainBundle.resourceURL URLByAppendingPathComponent:@"game/index.html"];
    return frame.isMainFrame && frame.request.URL.isFileURL && [frame.request.URL.path isEqualToString:game.path];
}
- (void)webView:(WKWebView *)view runOpenPanelWithParameters:(WKOpenPanelParameters *)parameters
        initiatedByFrame:(WKFrameInfo *)frame completionHandler:(void (^)(NSArray<NSURL *> *))complete {
    if(![self isGameFrame:frame]) { complete(nil); return; }
    NSOpenPanel *panel=[NSOpenPanel openPanel];
    panel.message=@"选择导出的小城文件（.json）";
    panel.allowsMultipleSelection=NO;
    panel.canChooseDirectories=NO;
    [panel beginSheetModalForWindow:self.window completionHandler:^(NSModalResponse response) {
        complete(response==NSModalResponseOK ? panel.URLs : nil);
    }];
}
- (void)userContentController:(WKUserContentController *)controller didReceiveScriptMessage:(WKScriptMessage *)message
        replyHandler:(void (^)(id,NSString *))reply {
    NSDictionary *file=[message.body isKindOfClass:NSDictionary.class] ? message.body : nil;
    NSString *text=file[@"text"], *name=file[@"filename"];
    if(![self isGameFrame:message.frameInfo] || ![text isKindOfClass:NSString.class] ||
       ![name isKindOfClass:NSString.class] || ![name.pathExtension isEqualToString:@"json"] ||
       [text lengthOfBytesUsingEncoding:NSUTF8StringEncoding]>1024*1024) {
        reply(nil,@"无法导出小城"); return;
    }
    NSSavePanel *panel=[NSSavePanel savePanel];
    panel.nameFieldStringValue=name.lastPathComponent;
    panel.message=@"保存小城文件（.json）";
    [panel beginSheetModalForWindow:self.window completionHandler:^(NSModalResponse response) {
        if(response!=NSModalResponseOK) { reply(@NO,nil); return; }
        NSError *error=nil;
        if([text writeToURL:panel.URL atomically:YES encoding:NSUTF8StringEncoding error:&error]) reply(@YES,nil);
        else reply(nil,error.localizedDescription);
    }];
}
- (void)webViewWebContentProcessDidTerminate:(WKWebView *)view { [view reload]; }
- (void)webView:(WKWebView *)view didFinishNavigation:(WKNavigation *)nav {
    if(self.verify)[self checkLoaded];
}
- (void)checkLoaded {
    NSString *js=
        @"(()=>{const el=x=>document.getElementById(x);if(!el('loading').hidden)return null;"
        @"const gl=el('model').getContext('webgl2');"
        @"const buttons=Array.from(document.querySelectorAll('#options [data-type]'));"
        @"const items=new Set(buttons.map(b=>b.dataset.type));"
        @"const expected=['cedar','camellia','chrysanthemum','loquat','narcissus',"
        @"'noodles','parasol','incense','bookshop','qinHouse','chess','smith','joiner',"
        @"'paperMill','well','oilPress','silkworm'];"
        @"const closeOK=['freeCity','songCities'].every(tab=>{"
        @"el('generate').click();el(tab).click();"
        @"const c=el('close'),r=c.getBoundingClientRect();"
        @"const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);"
        @"if(!c.contains(hit))return false;hit.click();return !el('panel').open});"
        @"el('panel').close();el('menu').click();"
        @"Array.from(document.querySelectorAll('#content .row')).find(b=>b.textContent.includes('营造历史'))?.click();"
        @"const files=!!(el('townExport')&&el('townImport')&&window.webkit?.messageHandlers?.exportTown);"
        @"el('panel').close();"
        @"el('lifeOpen').click();"
        @"const wards=document.querySelectorAll('.wardCard').length;"
        @"const metrics=document.querySelectorAll('.townMeter').length;"
        @"const chapter=k=>document.querySelector('[data-chapter='+k+']').click();"
        @"chapter('people');const hours=document.querySelectorAll('.lifeHour').length;"
        @"const hour=n=>document.querySelector('.dayHours button:nth-child('+n+')').click();"
        @"hour(6);const selected=el('lifeClock').textContent;hour(1);hour(1);"
        @"const phase=selected==='申时'&&el('lifeClock').textContent===selected;"
        @"chapter('transport');const goods=document.querySelectorAll('.cargoGuide>div').length;"
        @"chapter('holidays');const festivals=document.querySelectorAll('.festivalCard').length;"
        @"document.querySelector('[data-festival=lantern]').click();"
        @"const life=wards===10&&metrics===6&&hours===8&&goods===5&&festivals===10"
        @"&&!!document.querySelector('.riddleBox')&&el('lifeFestival').textContent==='元宵';"
        @"const ok=life && closeOK && files && phase && document.title==='手绘古代小城' && el('rename') && gl && !el('model').hidden "
        @"&& gl.drawingBufferWidth>0 && document.querySelectorAll('#tray button').length===9 "
        @"&& items.size===77 && items.size===buttons.length && expected.every(t=>items.has(t)) "
        @"&& el('parcels').textContent.length>0 && document.fonts.check('24px Brush');"
        @"return [!!ok,el('pop').textContent,gl?.drawingBufferWidth,gl?.drawingBufferHeight,items.size,life,closeOK,files,phase]})()";
    [self.web evaluateJavaScript:js completionHandler:^(id value,NSError *error){
        if(error){NSLog(@"%@",error);exit(1);}
        if([value isKindOfClass:NSArray.class]){
            NSLog(@"WebKit check (3D, population, width, height, catalogue, town life, close, files, phase) = %@",value);
            exit([value[0] boolValue]?0:1);
        }
        dispatch_after(dispatch_time(DISPATCH_TIME_NOW,NSEC_PER_SEC/2),dispatch_get_main_queue(),^{[self checkLoaded];});
    }];
}
@end
int main(int argc, const char *argv[]) {
    @autoreleasepool {
        NSApplication *app=NSApplication.sharedApplication;
        Game *delegate=[Game new];
        app.delegate=delegate;
        [app run];
    }
    return 0;
}
