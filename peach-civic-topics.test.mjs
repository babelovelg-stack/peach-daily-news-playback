import test from 'node:test';
import assert from 'node:assert/strict';
import {civicEnabled} from './peach-civic-topics.mjs';
import {editorialAngle, feedsForIssue} from './peach-editorial-focus.mjs';
import {newsQualityIssues} from './peach-content-quality.mjs';

const start = new Date('2026-12-30T18:00:00+08:00');
const earlier = new Date(+start - 1);
test('civic sources and coverage start at the issue cutoff', () => {
  assert.equal(civicEnabled(earlier), false);
  assert.equal(civicEnabled(start), true);
  const previous = feedsForIssue([], earlier);
  const feeds = feedsForIssue([], start);
  assert.deepEqual(feeds.slice(0,previous.length), previous);
  assert.deepEqual(feeds.slice(previous.length).map(f=>[f.focusOnly,f.url]), [
    [true,'https://www.chinanews.com.cn/rss/health.xml'], [true,'https://www.chinanews.com.cn/rss/life.xml']
  ]);
});

// Synthetic reports. Each explanation must also pass the existing topic checks.
const cases = [
  ['时政','城市基础设施建设规划印发','城市基础设施建设规划提出更新老旧管道，优先解决居民区积水问题。'],
  ['时政','财政部下达职业教育经费预算','这笔职业教育经费预算主要用于改善职业学校的实训条件。'],
  ['时政','报告：本市一般公共预算安排职业教育经费超三亿元','当地人大审议职业教育法实施情况的报告。报告指出，本市一般公共预算安排职业教育经费超三亿元，主要用于改善职业学校办学条件。'],
  ['时政','家电以旧换新补贴标准公布','新一轮家电以旧换新补贴列出了可申请的产品种类和补贴标准。'],
  ['时政','失业保险稳就业政策出台','失业保险稳就业政策明确了企业申请稳岗补贴的条件和办理期限。'],
  ['社会','本市开通讨薪热线','本市工人可拨打讨薪热线反映拖欠工资的情况，工作人员会跟进处理。'],
  ['社会','检方加强劳动者保护领域问题综合治理 助农民工讨薪十万余元','当地检察机关加强劳动者保护领域问题综合治理。检察机关办理农民工支持起诉案件十件，帮助农民工讨薪十万余元。'],
  ['社会','社区新增养老服务站','社区养老服务站为附近老人提供送餐服务，行动不便的老人可在家取餐。'],
  ['时政','城乡居民养老保险缴费标准调整','本市调整城乡居民养老保险缴费档次，参保人可选择适合自己的缴费标准。'],
  ['时政','未成年人网络保护条例草案公开征求意见','未成年人网络保护条例草案列出保护个人信息的办法，家长可以在线提出意见。'],
  ['时政','义务教育入学政策公布','本市公布义务教育入学政策，向家长说明随迁子女报名的条件和时间。'],
  ['时政','医保报销新规公开征求意见','医保报销新规草案列出门诊费用的报销范围，居民可在月底前提出意见。'],
  ['社会','校园食品安全抽检结果公布','食品安全抽检覆盖多所学校食堂，工作人员逐批检查了供应给学生的食材。'],
  ['时政','儿童福利机构成年安置办法印发','办法明确了儿童福利机构收养的孩子成年后参加就业培训和住房安置的条件。'],
  ['时政','代表建议延长课后服务时间','代表建议学校把课后服务时间延长到傍晚，方便下班较晚的家长接孩子。'],
  ['社会','社区图书馆试行延时开放','社区图书馆把周五的借阅服务延长到晚上，读者可以在下班或放学后还书。'],
  ['社会','车站无障碍通道投入使用','无障碍通道连接站台和出口，乘客坐轮椅就能从站台到达出站口。'],
  ['社会','市区新增公交线路','市区新开的公交线路串起三个小区和医院，居民去看病可以少换一次车。'],
  ['时政','水污染治理方案发布','水污染治理方案要求排查河道周边的排污口，并定期公布水质监测结果。']
];
for (const [pillar,title,summary] of cases) test(title, () => {
  assert.ok(!editorialAngle(title,earlier,summary)?.civic);
  const angle = editorialAngle(title,start,summary);
  assert.equal(angle?.civic,true);
  assert.equal(angle.pillar,pillar);
  for (const text of [angle.value, angle.impact]) assert.ok(text.length >= 75 && text.length <= 100);
  assert.deepEqual(newsQualityIssues({sourceTitle:title,sourceDescription:summary,title,summary,...angle,asOf:start}), []);
});
test('no civic priority for advertising, title echoes, slogans or unrelated changes', () => {
  for (const [title,description] of [
    ['医保报销办法发布','医保报销办法发布。'],
    ['举办食品安全宣传活动','学生在食品安全宣传活动上学习如何查看生产日期。'],
    ['养老服务引热议','养老服务受到大家关注。当地发布了公交票价调整办法。'],
    ['养老服务引热议','大家讨论养老服务站，另发布公交票价调整方案。'],
    ['医保报销政策宣传月开幕','医保部门发布医保报销政策宣传视频，介绍报销手续如何办理。'],
    ['各方关注农民工讨薪','农民工讨薪遇到困难，工人说还有三万元工资没有发放。'],
    ['医保报销新规发布','当地新增了通往图书馆的公交线路，方便学生周末到馆。'],
    ['限时抢购家电以旧换新','家电以旧换新补贴细则发布，部分商品可申请补贴。']
  ]) assert.ok(!editorialAngle(title,start,description)?.civic,title);
});
