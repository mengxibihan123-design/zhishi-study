// Confirmed student dates only. Never extrapolate by weekday or repeat annually.
export const calendarURL='https://soe.njit.edu.cn/info/1098/2038.htm'
const notice=n=>'https://www.njit.edu.cn/info/1043/'+n+'.htm'
function item(start,end,kind,tag,detail,source){
 return {start,end:end||start,kind,tag,detail,url:source?notice(source):calendarURL}
}
export const schoolDates=[
 item('2026-01-01','2026-01-03','off','元旦','元旦放假',26307),
 item('2026-01-04',null,'class','上课','按课表上课',26307),
 item('2026-04-04','2026-04-06','off','清明','清明节放假',26650),
 item('2026-05-01','2026-05-05','off','五一','劳动节放假',26859),
 item('2026-05-09',null,'class','上课','按课表上课',26859),
 item('2026-06-19','2026-06-21','off','端午','端午节放假',27199),
 item('2026-06-22',null,'class','上课','按课表上课',27199),
 item('2026-07-11','2026-08-28','break','暑假','学生暑假',27351),
 item('2026-08-29','2026-08-30','return','报到','老生返校报到',27351),
 item('2026-08-31',null,'class','开课','第一学期正式上课',27351),
 item('2026-09-20',null,'class','调课','按 10 月 6 日（周二）课表上课',27702),
 item('2026-09-25','2026-09-27','off','中秋','中秋节放假',27702),
 item('2026-09-28','2026-09-30','pause','停课','暂停原课表，补课由院系及任课教师安排',27702),
 item('2026-10-01','2026-10-07','off','国庆','国庆节放假',27702),
 item('2026-10-10',null,'class','调课','按 10 月 7 日（周三）课表上课',27702),
 item('2027-01-01','2027-01-03','off','元旦','元旦放假',28425),
 item('2027-01-16','2027-02-19','break','寒假','学生寒假'),
 item('2027-02-06',null,'off','春节','春节'),
 item('2027-02-20','2027-02-21','return','报到','返校报到'),
 item('2027-02-22',null,'class','开课','第二学期正式上课'),
 item('2027-04-05',null,'off','清明','清明节'),
 item('2027-05-01',null,'off','五一','劳动节'),
 item('2027-06-09',null,'off','端午','端午节'),
 item('2027-07-03','2027-08-27','break','暑假','学生暑假')
]
export const schoolRange=(from,to)=>schoolDates.filter(e=>e.start<=to&&e.end>=from)
export function schoolDay(date){
 const list=schoolRange(date,date)
 if(!list.length)return null
 const primary=list.find(e=>e.kind!=='break')||list[0]
 return {...primary,detail:list.map(e=>e.detail).join(' · ')}
}
