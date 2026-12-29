import test from 'node:test';
import assert from 'node:assert/strict';
import {collectNews, buildEmail, buildNewsAuditManifest, approvedPlaybackDataForIssue, buildPlaybackSpeechText,
  renderPlaybackArticleHtml, validateMessageQuality, buildMergedBackfillEmail} from './peach-daily-news.mjs';
import {validateNewsAuditManifest} from './peach-news-self-check.mjs';
import {leadLines} from './peach-civic-brief.mjs';

const start = new Date('2026-12-30T18:00:00+08:00');
const prior={lastQuestion:'计算题：三组同学，每组四人，共有多少人？\nA. 7人\nB. 12人\nC. 15人',lastAnswer:'答案：B。三乘四等于十二。',lastSentDate:'2026-12-28'};
test('only the concrete source sentence is used, never a title echo or popularity',async()=>{
  const headline='职业教育经费预算安排公布';
  const filler='职业教育经费预算安排受到许多学生和家长关注。大家向记者询问学校老师的看法。';
  const detail='财政部门公布职业教育经费预算，将为困难学校添置实训设备。';
  assert.equal((await collect([[headline,filler]])).length,0);
  const msg=await issue([[headline,filler+detail]]);
  assert.equal(msg.quality.issues[0].newsItems[0].summary,detail);
});
test('an adopted draft is not still a consultation; a long story keeps the case before its question',()=>{
  const item={title:'公共图书馆条例草案正式通过',summary:'公共图书馆条例草案经表决通过，明年起施行。',value:'甲'.repeat(215),impact:'乙'.repeat(215)};
  const lines=leadLines(item,start,0);
  const text=lines.map(l=>l.text).join('');
  assert.doesNotMatch(text,/还在讨论/);
  assert.ok(text.includes('小宇') && text.indexOf('小宇')<text.indexOf('最能说明'));
});
const library = ['社区图书馆开始延时开放', '社区图书馆把周五的借阅服务延长到晚上，读者可以在下班或放学后还书。'];
const policy = ['公共图书馆条例草案发布并征求意见', '公共图书馆条例草案列出面向儿童的借阅安排，读者可以在规定时间内提交意见。'];
const robot = ['机器人挑战赛公布自主避障任务成绩', '机器人挑战赛要求机器绕开障碍搬运物体，评委按完成时间和搬运准确度记录成绩。'];
const budget = ['职业教育经费纳入年度公共预算', '人大常委会听取职业教育经费报告，报告说明了当地一般公共预算中职业教育经费的安排和用途。'];
const city = ['有关部门印发城市基础设施建设规划', '有关部门联合印发城市基础设施建设规划，提出统筹安排供水管道和道路的建设时间。'];
const collect = (items,asOf=start,age=3600000,publisher) => {
  const feeds=items.map((_,i)=>({category:'中国',name:'来源'+i,publisher:publisher||'测试报'+i,url:'https://source'+i+'.test/rss',weight:30-i*3}));
  return collectNews(asOf,{}, {curatedItems:[],feedList:feeds,fetchImpl:async url=>{
    const i=feeds.findIndex(f=>f.url===url);
    if(i===-1) return new Response('article');
    const [title,desc]=items[i];
    return new Response('<rss><channel><item><title>'+title+'</title><description>'+desc+'</description><pubDate>'+
      new Date(+asOf-age).toUTCString()+'</pubDate><link>https://source'+i+'.test/story</link></item></channel></rss>');
  }});
};
async function issue(items,asOf=start) {
  const news=await collect(items,asOf);
  assert.equal(news.length,items.length,JSON.stringify(news.selectionEvidence.rejected));
  const message=buildEmail(news,prior, {asOf});
  validateMessageQuality(message,prior);
  const audit=buildNewsAuditManifest(message,prior);
  assert.deepEqual(validateNewsAuditManifest(audit),[]);
  assert.equal(buildPlaybackSpeechText(message.playbackData),buildPlaybackSpeechText(approvedPlaybackDataForIssue(audit.issues[0])));
  return message;
}
test('closed pilots, adopted drafts, and student buses use the right case study',async()=>{
  for(const [title,summary,concept] of [
    ['全市公共图书馆结束试点正式施行新规','本市公共图书馆借阅新规正式施行，全市所有公共图书馆都可办理跨馆还书。','公共文化服务'],
    ['公共图书馆条例草案获通过','当地审议公共图书馆条例，明确规定每周至少开放六天，新规定自明年起施行。','公共文化服务'],
    ['杭州新增学生公交线路','杭州新增公交线路，沿途经过多所学校，学生上学不用再换两次车。','方便不同人出行'],
    ['社区图书馆试行延时开放','社区图书馆试行周五延时开放，学生可以在放学后借阅图书。','从小范围试验']
  ]){
    const msg=await issue([[title,summary]]);
    assert.ok(msg.text.includes('今天的考点是'+concept),title);
  }
});
test('a policy leads, then a public service, with just one guided exercise',async()=>{
  const msg=await issue([robot,library,policy]);
  assert.deepEqual(msg.quality.issues[0].newsItems.map(n=>n.pillar),['时政','社会','科技']);
  assert.match(msg.text,/征求意见/);
  assert.match(msg.text,/公众参与/);
  for(const block of msg.playbackData.blocks.slice(1)) assert.equal(block.lines.length,3);
  assert.equal(msg.text.match(/时政小练习/g)?.length,1);
  assert.ok(!msg.nextState.lastQuestion.includes('时政小练习'));
});
for(const item of [library,policy,budget,city,robot]) test('one lead, evidence, explanation and advice: '+item[0],async()=>{
  const msg=await issue([item]);
  const {lines}=msg.playbackData.blocks[0];
  const qIndex=lines.findIndex(l=>l.label==='时政小练习');
  assert.ok(qIndex>=4);
  const size=lines.slice(0,qIndex).reduce((n,l)=>n+l.text.replace(/\s/g,'').length,0);
  assert.ok(size>=450 && size<=600,'lead size: '+size);
  const practice=lines.slice(qIndex);
  assert.deepEqual(practice.map(l=>l.label),['时政小练习','找线索','答案与解析','给桃子的建议']);
  assert.match(practice[0].text,/？.*甲[，、].+乙[，、].+/);
  assert.match(practice[2].text,/选[甲乙]。/);
  const page=renderPlaybackArticleHtml(msg.playbackData,'https://example.test/');
  const speech=buildPlaybackSpeechText(msg.playbackData);
  for(const line of practice) for(const text of [msg.text,msg.html,page,speech]) {
    assert.ok(text.replace(/[“”]/g,'').includes(line.text.replace(/[“”]/g,'')),line.label);
  }
  assert.doesNotMatch(speech,/今日探索题|明天公布参考答案/);
});
test('chooses the supported option consistently even as the positions rotate',async()=>{
  const answers=new Set();
  for(const offset of [0,1]) {
    const msg=await issue([policy],new Date(+start+offset*86400000));
    const [q,,answer]=msg.playbackData.blocks[0].lines.slice(-4);
    const letter=answer.text.match(/选([甲乙])。/)[1];
    answers.add(letter);
    const correct=q.text.split(letter+'，')[1].split('。')[0];
    assert.match(correct,/意见|建议/);
    assert.doesNotMatch(correct,/已经施行|已经生效/);
  }
  assert.equal(answers.size,2);
});
test('no change to historic issues; no fake prompt in science; same-source cap stays in force',async()=>{
  const previous=await issue([library],new Date(+start-86400000));
  assert.equal(previous.playbackData.blocks[0].lines.length,3);
  for(const news of [await collect([policy],start,86400000),await collect([[city[0],city[0]+'。']]),await collect([['限时抢购'+city[0],city[1]]])]) {
    assert.equal(news.length,0);
    const msg=buildEmail(news,{}, {asOf:start});
    assert.equal(msg.quality.issues[0].contentMode,'science');
    assert.doesNotMatch(msg.text,/时政小练习|给桃子的建议/);
  }
  assert.equal((await collect([city,policy,robot],start,3600000,'同一家报纸')).length,2);
});
test('a merged issue makes the lead decision for each date',async()=>{
  const earlier=new Date(+start-86400000);
  const msg=await buildMergedBackfillEmail([earlier,start],prior,{collect:date=>collect([+date===+earlier?robot:policy],date)});
  assert.equal(msg.text.match(/时政小练习/g)?.length,1);
  assert.equal(buildPlaybackSpeechText(msg.playbackData),buildPlaybackSpeechText({issues:msg.quality.issues.map(approvedPlaybackDataForIssue)}));
});
