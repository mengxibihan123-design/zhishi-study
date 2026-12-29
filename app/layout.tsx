import './globals.css'
export const metadata={title:'知时 · 自习室',description:'学习计划、专注计时和每天的复盘',icons:{icon:'/favicon.svg',apple:'/zhishi-180.png'},manifest:'/manifest.webmanifest',appleWebApp:{capable:true,title:'知时'}};
export const viewport={width:'device-width',initialScale:1,themeColor:'#193d32',viewportFit:'cover'};
export default function Layout({children}:{children:React.ReactNode}){return <html lang="zh-CN"><body>{children}</body></html>}
