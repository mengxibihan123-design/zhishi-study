import Desk from './Desk';
import {accountMode,chatGPTSignInPath,chatGPTSignOutPath,getChatGPTUser} from './chatgpt-auth';

export const dynamic='force-dynamic';

export default async function Page(){
 if(!accountMode())return <Desk uid="" />
 const who=await getChatGPTUser()
 if(!who)return (
   <main className="accountEntry">
     <section>
       <h1>知时 · 自习室</h1>
       <p>使用自己的账号登录，继续学习，查看你的任务、专注记录和手记。</p>
       <a className="primary" href={chatGPTSignInPath('/')}>使用 ChatGPT 登录</a>
       <small>使用共用设备时，请在离开前退出登录。</small>
     </section>
   </main>
 )
 return <Desk key={who.userId} uid={who.userId} signOut={chatGPTSignOutPath('/')} />
}
