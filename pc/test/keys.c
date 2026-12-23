/* 按键测试：keys 共享目录 用户目录 < 按键脚本。每行一段按键，{space} {Return} {Shift_L} 这种写特殊键；打印候选和上屏的字 */
#include <stdio.h>
#include <string.h>
#include <stdlib.h>
#include <rime_api.h>
#ifdef _WIN32
#include <windows.h>
#include <shellapi.h>
#endif
static RimeApi *A;static RimeSessionId S;
static void show(void){RIME_STRUCT(RimeContext,c);if(A->get_context(S,&c)){if(c.composition.length>0||c.menu.num_candidates){printf("  [%s]",c.composition.preedit?c.composition.preedit:"");for(int i=0;i<c.menu.num_candidates;i++){printf("  %d%s%s",i+1,i==c.menu.highlighted_candidate_index?"*":" ",c.menu.candidates[i].text);if(c.menu.candidates[i].comment&&*c.menu.candidates[i].comment)printf("(%s)",c.menu.candidates[i].comment);}printf("  第%d页%s\n",c.menu.page_no+1,c.menu.is_last_page?"·末页":"");}A->free_context(&c);}}
static char out[4096];
static void take(void){RIME_STRUCT(RimeCommit,c);if(A->get_commit(S,&c)){strncat(out,c.text,sizeof out-strlen(out)-1);A->free_commit(&c);}}
static void key(int k,int m){int h=A->process_key(S,k,m);take();if(!h&&k<128&&!m){char b[2]={(char)k,0};strcat(out,b);}else if(!h&&!(m&(1<<30)))strcat(out,k==0xff0d?"<回车>":k==0xff08?"<退格>":"");}
int main(int n,char**v){
#ifdef _WIN32
  SetConsoleOutputCP(65001);
  {int c;LPWSTR*w=CommandLineToArgvW(GetCommandLineW(),&c);for(int i=0;i<c&&i<8;i++){static char b[8][1024];WideCharToMultiByte(65001,0,w[i],-1,b[i],1024,0,0);v[i]=b[i];}} /* 和小狼毫一样，路径用 UTF-8 传 */
#endif
  A=rime_get_api();RIME_STRUCT(RimeTraits,t);t.shared_data_dir=v[1];t.user_data_dir=v[2];t.distribution_name="t";t.distribution_code_name="t";t.distribution_version="1";t.app_name="rime.t";t.min_log_level=2;
  A->setup(&t);A->initialize(&t);if(A->start_maintenance(1))A->join_maintenance_thread();
  S=A->create_session();char sch[99]="";A->get_current_schema(S,sch,99);printf("方案 %s\n",sch);if(n>3)A->select_schema(S,v[3]);
  char l[1024];while(fgets(l,sizeof l,stdin)){l[strcspn(l,"\r\n")]=0;if(!*l)continue;out[0]=0;int quiet=l[0]=='!';
    for(char*p=l+quiet;*p;p++){if(*p=='{'&&strchr(p,'}')&&p[1]){char*e=strchr(p,'}');char nm[40]={0};int m=0;strncpy(nm,p+1,e-p-1);char*q=nm;if(!strncmp(q,"C-",2)){m|=4;q+=2;}if(!strncmp(q,"S-",2)){m|=1;q+=2;}
        int k=!strcmp(q,"space")?32:!strcmp(q,"Return")?0xff0d:!strcmp(q,"BackSpace")?0xff08:!strcmp(q,"Escape")?0xff1b:!strcmp(q,"Down")?0xff54:!strcmp(q,"Up")?0xff52:!strcmp(q,"Left")?0xff51:!strcmp(q,"Right")?0xff53:!strcmp(q,"Tab")?0xff09:!strcmp(q,"Delete")?0xffff:!strcmp(q,"Page_Down")?0xff56:!strcmp(q,"Shift")?0xffe1:q[0];
        if(k==0xffe1){key(k,0);key(k,1|(1<<30));}else key(k,m);p=e;}else key((unsigned char)*p,0);}
    printf("%s → 「%s」\n",l+quiet,out);if(!quiet)show();A->clear_composition(S);out[0]=0;take();}
  A->destroy_session(S);A->finalize();return 0;}
