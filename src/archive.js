import { additions } from './additions.js'
import { narrations } from './narrations.js'
// The file records document the individual photographs. References give
// additional historical context and, where available, an independent record.
const commons = 'https://commons.wikimedia.org/wiki/File:'
const yale = 'https://adhoc.yalepages.org/Collections/Nanking/'

const originals = [
  {
    title: '空袭南京',
    date: '1937年9月28日',
    image: 'images/archive/pingshijie.jpg',
    caption: '日军轰炸南京评事街后，市民聚集在倒塌的房屋旁。',
    text: '1937年夏，日本发动全面侵华战争。淞沪会战期间，日军飞机多次轰炸南京。9月27日，美国国务院的一封外交电报记下了日军空袭南京等地造成大批平民死亡的消息。第二天，南京城南的评事街遭到轰炸。照片中，街边的房屋已成瓦砾，废墟间还散落着日用器物。电报记录了接连发生的空袭，街头照片则保留了其中一处居民区遭破坏的现场。',
    source: '《日寇暴行实录》（1938年）',
    url: commons + 'Japanese_bombed_Nanjing_om_28_September_1937.jpg',
    credit: '摄影者不详，经盛鸿《西方新闻传媒视野中的南京大屠杀》转引。维基共享资源标注为中国公有领域。',
    reference: 'https://history.state.gov/historicaldocuments/frus1937v03/d619',
  },
  {
    title: '南京沦陷',
    date: '1937年12月13日',
    image: 'images/archive/zhonghuamen.jpg',
    caption: '日军在南京中华门外渡过秦淮河。',
    text: '1937年11月，上海沦陷，日军分路向南京推进。12月，中国守军在中华门等地抵抗。12月13日，南京沦陷。在此后约六周里，侵华日军在南京城内及郊区大规模屠杀平民和已放下武器的中国军人，实施强奸、抢劫和纵火等暴行。这幅照片来自日方出版的摄影集，显示的是日军的行进路线。要了解城内军民的遭遇，还需对照战时日记、口述证言和司法档案。',
    source: '朝日新闻社1938年出版的战地摄影集（中卷）',
    url: commons + 'Crossing_river_by_Gate_of_China01.jpg',
    credit: '原刊《支那事変写真全集》中卷，Sweeper tamonten 扫描。维基共享资源标注为日本公有领域。',
    reference: yale + 'about.html',
  },
  {
    title: '幕府山下',
    date: '1937年12月16日',
    image: 'images/archive/mufushan.jpg',
    caption: '南京北郊幕府山附近，日军将大批被俘的中国军人集中关押。',
    text: '南京沦陷前后，许多中国军人退到长江南岸，未能渡江。日军在乌龙山、幕府山一带俘获并关押了大批中国军人。日本《朝日画报》刊出了这张照片。战后，南京审判战犯军事法庭在谷寿夫案判决书中记载，日军将关押在幕府山的军民押往下关草鞋峡，实施集体屠杀。照片记录了关押的场面，判决书则依据证人证言等材料，追查被俘者此后的遭遇。',
    source: '《朝日画报》1938年1月5日刊',
    url: commons + 'Chinese_captives_in_Nanking.jpg',
    credit: '上野特派员摄，Sweeper tamonten 扫描。维基共享资源标注为日本公有领域。',
    reference: 'https://zh.wikisource.org/zh-hans/國防部審判戰犯軍事法庭判決三十六年度審字第壹號',
  },
  {
    title: '妇孺的避难所',
    date: '1937年冬',
    image: 'images/archive/ginling.jpg',
    caption: '魏特琳参与救助的难民队伍，前排一名女子手持旗帜。',
    text: '1937年11月，拉贝等人组织南京安全区国际委员会，为来不及撤离的市民提供住处和食物。金陵女子文理学院是区内的收容所之一。留守校园的美国教师魏特琳和中国同事接纳了大批妇女儿童。她在日记中记下难民的处境，也记录了日军闯入校园时她与同事的交涉。收容所虽然能提供临时住所，仍无法隔绝外面的暴力。',
    source: '侵华日军南京大屠杀遇难同胞纪念馆',
    url: commons + 'Minnie_Vautrin_helped_the_refugees_in_1937.jpg',
    credit: '据维基共享资源所载纪念馆受赠照片，摄影者不详。该页标注为中国公有领域。',
    reference: yale + 'Vautrin.html',
  },
  {
    title: '金陵大学收容所',
    date: '1938年3月',
    image: 'images/archive/jinling.jpg',
    caption: '在金陵大学避难的市民聚集在校园草坪上。',
    text: '冬去春来，许多市民仍住在临时收容所里。金陵大学将多栋校舍开放给难民居住。耶鲁大学神学院图书馆收藏的福斯特夫妇相册中也保存着这张照片。相册的题注写明，照片拍于1938年3月，金陵大学各楼宇曾收容约一万人。这个数字说明了整个校园曾经承担的收容规模。画面里能看见的，只是其中一处空地上的人群。',
    source: '侵华日军南京大屠杀遇难同胞纪念馆',
    url: commons + 'Refugee_Shelter_at_Jinling_University.jpg',
    credit:
      '维基共享资源标注为中国公有领域。拍摄月份据耶鲁大学神学院图书馆同图档号 YDS-RG008-265-0002-0087。',
    reference: yale + 'Photographs.html#:~:text=YDS-RG008-265-0002-0087',
  },
  {
    title: '战后审判',
    date: '1947年',
    image: 'images/archive/trial.jpg',
    caption: '侵华日军原第六师团长谷寿夫在南京受审。',
    text: '1947年3月10日，南京审判战犯军事法庭判处谷寿夫死刑。法庭依据幸存者证言、慈善团体的埋葬记录等证据，在判决书中认定南京大屠杀的被害总数达三十万人以上。2015年，包括战时记录和战后调查、审判材料在内的《南京大屠杀档案》入选联合国教科文组织《世界记忆名录》。',
    source: '《南京大屠杀图录》（五洲传播出版社，2005年）',
    url: commons + 'Tani_Hisao_on_trial_1.jpg',
    credit: '摄影者不详。维基共享资源标注为中国公有领域。',
    reference: 'https://www.unesco.org/en/memory-world/documents-nanjing-massacre',
  },
]

export const sections = ['战火逼近南京', '沦陷与救援', '见证与审判']
const [airRaid, occupation, captivity, women, university, trial] = originals
const [shanghai, gate, shelter, temple, telegram, appendix] = additions
export const exhibits = [
  shanghai,
  airRaid,
  gate,
  occupation,
  shelter,
  captivity,
  women,
  temple,
  telegram,
  university,
  trial,
  appendix,
].map((item, i) => ({
  ...item,
  id: String(i + 1).padStart(2, '0'),
  section: sections[Math.floor(i / 4)],
  narration: narrations[i],
}))

export const memorial = {
  id: '13',
  title: '30万人以上',
  date: '1947年3月10日',
  section: '遇难同胞纪念墙',
  image: 'images/archive/judgment.png',
  caption: '《战犯谷寿夫判决书正本》影印本第 3 页，竖排右起第 5 栏载有“被害總數達三十萬人以上”。',
  text: '1947年3月10日，国防部审判战犯军事法庭在南京对谷寿夫案作出判决。判决书在“事实”一节记载了集体屠杀、零星屠杀和慈善机构收埋遗体的情况，认定“被害总数达三十万人以上”。',
  explanation:
    '现有史料无法确认精确到个位的遇难总数。遇难者名单墙镌刻的是已经查证的姓名，许多遇难者的姓名至今未能查明。名单上的人数只涵盖了全体遇难者的一部分。',
  source: '中国国家图书馆藏《战犯谷寿夫判决书正本》',
  credit: '国防部审判战犯军事法庭，三十六年度审字第壹号。影印本经维基共享资源提供。',
  url: commons + 'NLC416-07jh009166-3792_戰犯谷壽夫判決書正本.pdf?page=3',
  reference: 'https://www.19371213.com.cn/about/regulations/202505/W020250521391543549492.pdf',
  names: 'https://www.19371213.com.cn/information/news/202611/t20261130_6051859.html',
  narration: narrations.at(-1),
}
