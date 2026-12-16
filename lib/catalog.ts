export const majors = [
  { id: 'jizi', name: '机自', description: '机械设计制造及其自动化' },
  { id: 'nongji', name: '农机', description: '农业机械化及其自动化' },
  { id: 'chengxing', name: '成型', description: '材料成型及控制工程' },
  { id: 'gongshe', name: '工设', description: '工业设计' },
] as const;

export const batches = ['冬令营', '夏令营', '预推免', '九推', '十推'] as const;

export const degreeLevels = ['学硕', '专硕', '直博', '工程硕士', '工程博士'] as const;

export const backgroundFields = [
  ['destination', '保研院校及学院'], ['graduate_major', '保研专业'], ['admission_level', '录取层次'],
  ['undergrad_major', '本科专业'], ['ranking', '专业排名'], ['research', '科研情况'],
  ['competitions', '竞赛情况'], ['honors', '荣誉奖项'],
] as const;

export const tipFields = [
  ['transport', '交通方式'], ['hotel', '酒店选择'], ['entrance', '入校方式'], ['other_tip', '其他提示'],
] as const;

export type University = {
  id: string; name: string; aliases: string[]; province: string; color: string; tier: '985' | '211' | 'double-first-class' | 'ucas' | 'institute';
  rank: number | null; referenceRank: boolean;
  admissions?: 'ustc';
};

export const universityTierLabels = {
  '985': '985',
  '211': '211',
  'double-first-class': '双一流',
  ucas: '国科大',
  institute: '科研院所',
} as const satisfies Record<University['tier'], string>;

// 2026 ShanghaiRanking BCUR. The final column is the main ranking, a single-subject
// reference ranking (*), or no comparable rank (-). Baoding shares NCEPU's rank.

const project985 = `zju|浙江大学|浙大|浙江|003F88|3
hit|哈尔滨工业大学|哈工大,哈工|黑龙江|145599|12
xjtu|西安交通大学|西交,西交大|陕西|C8161E|10
hust|华中科技大学|华科,华科大,华中科大|湖北|004A98|9
sjtu|上海交通大学|上交,上交大,上海交大|上海|C8161E|4
hnu|湖南大学|湖大,岳麓书院|湖南|9C182F|31
cqu|重庆大学|重大|重庆|00529B|34
scu|四川大学|川大|四川|A72237|16
nwpu|西北工业大学|西工大,西北工大|陕西|00498E|23
thu|清华大学|清华,清北|北京|660874|1
bit|北京理工大学|北理,北理工|北京|005D41|14
buaa|北京航空航天大学|北航|北京|00529B|11
tju|天津大学|天大,北洋大学|天津|00529B|20
dlut|大连理工大学|大工,大连理工|辽宁|004B97|28
seu|东南大学|东南,东大|江苏|006C55|15
scut|华南理工大学|华南理工,华工|广东|005BAC|32
pku|北京大学|北大,清北|北京|8C0000|2
ruc|中国人民大学|人大,中国人大|北京|A71D2F|17
cau|中国农业大学|中农,中农大|北京|177044|24
bnu|北京师范大学|北师大|北京|00498E|19
muc|中央民族大学|中央民大|北京|A92B34|79*
nku|南开大学|南开|天津|711A5F|21
neu|东北大学|东大,东北大|辽宁|A51232|38
jlu|吉林大学|吉大|吉林|004991|26
fdu|复旦大学|复旦|上海|0E419C|5
tongji|同济大学|同济|上海|00478A|18
ecnu|华东师范大学|华东师大,华师大|上海|9A1629|29
nju|南京大学|南大|江苏|5D2C75|6
ustc|中国科学技术大学|中科大,中国科大|安徽|004B97|7
xmu|厦门大学|厦大|福建|004B8C|25
sdu|山东大学|山大|山东|A51C30|22
ouc|中国海洋大学|中国海大,中海洋|山东|0072BC|51
whu|武汉大学|武大|湖北|176E50|8
csu|中南大学|中南,中南大|湖南|005B9A|27
nudt|国防科技大学|国防科大,国科大|湖南|A7202A|-
sysu|中山大学|中山,中大|广东|006D50|13
uestc|电子科技大学|成电,电子科大|四川|0056A0|33
nwafu|西北农林科技大学|西农,西北农林|陕西|007844|69
lzu|兰州大学|兰大|甘肃|00549D|40`;

const project211 = `bjtu|北京交通大学|北交,北交大|北京|A5202B|41
bjut|北京工业大学|北工大|北京|0054A7|65
ustb|北京科技大学|北科,北科大|北京|00519A|35
buct|北京化工大学|北化,北化工|北京|005BAC|57
bupt|北京邮电大学|北邮|北京|005BAC|50
bjfu|北京林业大学|北林|北京|006B4C|83
bucm|北京中医药大学|北中医|北京|116840|63*
bfsu|北京外国语大学|北外|北京|0A5489|79*
cuc|中国传媒大学|中传|北京|9D1428|82*
cufe|中央财经大学|央财,中财|北京|A51931|42*
uibe|对外经济贸易大学|贸大,外经贸|北京|A8202C|57*
bsu|北京体育大学|北体,北体大|北京|BA202C|177*
ccom|中央音乐学院|央音|北京|871D2B|-
cupl|中国政法大学|法大,中政|北京|A71B32|56*
ncepu|华北电力大学|华电,华北电力北京|北京|00529B|84
ncepu-bd|华北电力大学（保定）|保定华电,华电保定|河北|00529B|84
cumtb|中国矿业大学（北京）|矿大北京|北京|0B5295|76
cupb|中国石油大学（北京）|石大北京|北京|B12025|62
cugb|中国地质大学（北京）|地大北京|北京|00529B|75
tmu|天津医科大学|天津医大,天医|天津|005C9A|60*
hebut|河北工业大学|河工大,河北工大|河北/天津|005B9B|107
tyut|太原理工大学|太理,太原理工|山西|00538B|97
imu|内蒙古大学|内大|内蒙古|00649B|114
lnu|辽宁大学|辽大|辽宁|962734|125
dlmu|大连海事大学|大连海事,海大|辽宁|005691|113
nepu|东北师范大学|东北师大,东师|吉林|005D9E|48
ybu|延边大学|延大|吉林|005A9E|157
hrbeu|哈尔滨工程大学|哈工程,哈军工|黑龙江|00528C|43
neau|东北农业大学|东北农大,东农|黑龙江|087846|120
nefu|东北林业大学|东北林大,东林|黑龙江|006747|115
ecust|华东理工大学|华理,华东理工|上海|00569C|42
dhu|东华大学|东华|上海|0052A0|72
sisu|上海外国语大学|上外|上海|00665E|81*
sufe|上海财经大学|上财|上海|862D46|35*
shu|上海大学|上大|上海|004A91|60
njau|南京农业大学|南农,南农大|江苏|007253|55
nuaa|南京航空航天大学|南航|江苏|005694|37
njust|南京理工大学|南理,南理工|江苏|00438C|36
cumt|中国矿业大学|矿大,徐州矿大|江苏|00529B|67
hhu|河海大学|河海|江苏|00569D|63
jiangnan|江南大学|江南,江大|江苏|0056A5|52
cpu|中国药科大学|药大,中国药大|江苏|006D54|88*
njnu|南京师范大学|南师,南师大|江苏|A31D31|58
suda|苏州大学|苏大|江苏|A32233|46
ahu|安徽大学|安大|安徽|9C2737|101
hfut|合肥工业大学|合工大,合肥工大|安徽|005294|80
fzu|福州大学|福大|福建|005DAA|77
ncu|南昌大学|昌大,南昌大|江西|A6192E|74
cup|中国石油大学（华东）|石大华东,中石大|山东|B01D28|73
zzu|郑州大学|郑大|河南|880000|44
cug|中国地质大学（武汉）|地大,武汉地大|湖北|00529B|56
whut|武汉理工大学|武理,武理工|湖北|005BAC|54
ccnu|华中师范大学|华中师大,华师|湖北|005AAA|53
hzau|华中农业大学|华农,华中农大|湖北|006C4D|45
zuel|中南财经政法大学|中南财大,中南财法|湖北|00559A|57*
hunnu|湖南师范大学|湖南师大,湖师大|湖南|005AAA|92
jnu|暨南大学|暨大|广东|9B212E|59
scnu|华南师范大学|华南师大,华师|广东|005097|79
gxu|广西大学|西大,广西大|广西|A52132|86
hainan|海南大学|海大,海南大|海南|00599E|87
swu|西南大学|西大,西南大|重庆|005398|61
swjtu|西南交通大学|西南交大,西南交|四川|0055A5|49
sicau|四川农业大学|川农,川农大|四川|007144|134
swufe|西南财经大学|西财,西南财大|四川|005499|66*
gzu|贵州大学|贵大|贵州|A4130E|85
ynu|云南大学|云大|云南|00518F|71
utibet|西藏大学|藏大|西藏|A4202D|201
xdu|西安电子科技大学|西电|陕西|A01A26|39
nwu|西北大学|西大,西北大|陕西|00569D|70
snnu|陕西师范大学|陕师大,陕西师大|陕西|A32636|63
chd|长安大学|长大,长安大|陕西|0C5192|89
qhu|青海大学|青大|青海|005891|203
nxu|宁夏大学|宁大,宁夏大|宁夏|006B4D|137
xju|新疆大学|新大|新疆|A01831|131
shzu|石河子大学|石大,石河子|新疆|006B46|135
navy-med|海军军医大学|第二军医大学,二军大,海军军医|上海|005D91|-
air-med|空军军医大学|第四军医大学,四军大,空军军医|陕西|005A9C|-`;

// This selector also includes Shenzhen University. UCAS has its own tab.
const doubleFirstClass = `sustech|南方科技大学|南科大,SUSTech|广东|006D77|30
shanghaitech|上海科技大学|上科大,ShanghaiTech|上海|9A1D2E|47
szu|深圳大学|深大,SZU|广东|9B1B48|66
nbu|宁波大学|宁大,NBU|浙江|004EA2|78
njupt|南京邮电大学|南邮,NJUPT|江苏|005BAA|82
njfu|南京林业大学|南林,南林大,NJFU|江苏|006A4E|93
henu|河南大学|河大,HENU|河南|004E98|95
nuist|南京信息工程大学|南信大,NUIST|江苏|004B97|98
cnu|首都师范大学|首师大,CNU|北京|004B8D|100
sxu|山西大学|山西大,SXU|山西|005197|102
scau|华南农业大学|华南农大,SCAU|广东|1F6F43|103
xtu|湘潭大学|湘大,XTU|湖南|8B1D24|117
swpu|西南石油大学|西南石大,SWPU|四川|004E9E|119
cdut|成都理工大学|成理,成都理工,CDUT|四川|00569C|127
tiangong|天津工业大学|天工大,天工,天津工大|天津|00529B|137
shou|上海海洋大学|上海海大,SHOU|上海|005596|143
pumc|北京协和医学院|协和医学院,协和,PUMC|北京|006341|16*
njmu|南京医科大学|南医大,南京医大,NJMU|江苏|00529B|47*
shutcm|上海中医药大学|上中医,SHUTCM|上海|00685B|68*
njucm|南京中医药大学|南中医,NJUCM|江苏|00634B|94*
gzucm|广州中医药大学|广中医,GZUCM|广东|006B4D|100*
cfau|外交学院|CFAU|北京|004B8D|105*
tjutcm|天津中医药大学|天中医,TJUTCM|天津|00685B|120*
cdutcm|成都中医药大学|成中医,CDUTCM|四川|006341|121*
sus|上海体育大学|上体,上海体院,上海体育学院,SUS|上海|00529B|131*
ppsuc|中国人民公安大学|公大,公安大学,PPSUC|北京|003B73|139*
gzhmu|广州医科大学|广医,广医大,GZHMU|广东|005596|140*
cafa|中央美术学院|央美,CAFA|北京|8C1D24|-
caa|中国美术学院|国美,CAA|浙江|8A2432|-
ccmusic|中国音乐学院|国音,中国音院|北京|8C1D24|-
shcmusic|上海音乐学院|上音,SHCM|上海|7C1E2E|-
chntheatre|中央戏剧学院|中戏|北京|8C1D24|-`;

function decode(source: string, tier: University['tier']): University[] {
  return source.split('\n').map((row) => {
    const [id, name, aliases, province, color, ranking] = row.split('|');
    return {
      id, name, aliases: aliases.split(','), province, color: `#${color}`, tier,
      rank: ranking === '-' ? null : Number.parseInt(ranking, 10), referenceRank: ranking.endsWith('*'),
    };
  });
}

// 2027 UCAS admissions directory. The requested CAS institutes recruiting through USTC
// are included for discovery and have their admissions channel marked separately.
const casInstitutes = `cas-air|中国科学院空天信息创新研究院|空天院,空天信息院,空天信息,中科院空天院|北京
cas-apm|中国科学院精密测量科学与技术创新研究院|精密测量院,精密测量,精测院,武汉物数所,测地所|湖北 · 武汉
cas-ciomp|中国科学院长春光学精密机械与物理研究所|长光所,长春光机所,长春光机|吉林 · 长春
cas-cnic|中国科学院计算机网络信息中心|网信中心,网络中心,计算机网络中心,中科院CNIC|北京
cas-csu|中国科学院空间应用工程与技术中心|空间应用中心,空间应用工程中心,空间应用中心CSU|北京
cas-dicp|中国科学院大连化学物理研究所|大连化物所,大化所,大连化物|辽宁 · 大连
cas-idsse|中国科学院深海科学与工程研究所|深海所,深海工程所,三亚深海所|海南 · 三亚
cas-fjirsm|中国科学院福建物质结构研究所|福建物构所,福州物构所,物构所|福建 · 福州
cas-gia|中国科学院赣江创新研究院|赣江院,赣江创新院,稀土学院|江西 · 赣州|ustc
cas-giec|中国科学院广州能源研究所|广能所,广州能源所,广州能源|广东 · 广州|ustc
cas-hfips|中国科学院合肥物质科学研究院|合肥物质院,合肥物质所,科学岛,科学岛分院|安徽 · 合肥|ustc
cas-ia|中国科学院自动化研究所|自动化所,中科院自动化所,CASIA|北京
cas-iaii|中国科学院工业人工智能研究所|工业人工智能所,工业AI所,南京工业人工智能所,工智所|江苏 · 南京
cas-ict|中国科学院计算技术研究所|计算所,计算技术所,中科院计算所|北京
cas-iee|中国科学院电工研究所|电工所,中科院电工所|北京
cas-iet|中国科学院工程热物理研究所|工程热物理所,工热所,热物理所|北京
cas-ihep|中国科学院高能物理研究所|高能所,高能物理所,中科院高能所|北京
cas-iie|中国科学院信息工程研究所|信工所,信息工程所,中科院信工所|北京
cas-imech|中国科学院力学研究所|力学所,中科院力学所|北京
cas-ime|中国科学院微电子研究所|微电子所,微电所,中科院微电子所|北京
cas-imp|中国科学院近代物理研究所|近物所,近代物理所,兰州近物所|甘肃 · 兰州
cas-imr|中国科学院金属研究所|金属所,沈阳金属所,中科院金属所|辽宁 · 沈阳|ustc
cas-microsat|中国科学院微小卫星创新研究院|微小卫星,微小卫星院,小卫星院,上海微小卫星工程中心|上海
cas-ioa|中国科学院声学研究所|声学所,中科院声学所|北京
cas-ioa-east|中国科学院声学研究所东海研究站|东海研究站,声学所东海站,东海站|上海
cas-ioe|中国科学院光电技术研究所|成光所,成都光电所,光电所,成都光电|四川 · 成都
cas-ipc|中国科学院理化技术研究所|理化所,中科院理化所,理化技术所|北京
cas-ipe|中国科学院过程工程研究所|过程所,过程工程所,中科院过程所|北京
cas-iscas|中国科学院软件研究所|软件所,中科院软件所,ISCAS|北京
cas-isem|中国科学院半导体研究所|半导体所,半导体研究所,中科院半导体所|北京
cas-licp|中国科学院兰州化学物理研究所|兰化所,兰州化物所,兰州化学物理所|甘肃 · 兰州
cas-ncnst|国家纳米科学中心|国家纳米中心,纳米中心,国纳中心,NCNST|北京
cas-nimte|中国科学院宁波材料技术与工程研究所|宁波材料所,宁波材料,中科院宁波材料所|浙江 · 宁波
cas-niaot|中国科学院南京天文光学技术研究所|南京天光所,天光所,南京天文光学所|江苏 · 南京
cas-nssc|中国科学院国家空间科学中心|国家空间科学中心,空间科学中心,空间中心,国家空间中心|北京
cas-ntsc|中国科学院国家授时中心|国家授时中心,授时中心,陕西天文台|陕西 · 西安
cas-qibebt|中国科学院青岛生物能源与过程研究所|青能所,青岛能源所,青岛生物能源所,青岛生物能源|山东 · 青岛
cas-sari|中国科学院上海高等研究院|上海高研院,上海高等院,上海高等研究院|上海
cas-sia|中国科学院沈阳自动化研究所|沈自所,沈阳自动化所,沈阳自动化,中科院沈自所,SIA|辽宁 · 沈阳
cas-siat|中国科学院深圳先进技术研究院|深先院,深圳先进院,深圳先进技术院,深圳先进技术研究院|广东 · 深圳
cas-sic|中国科学院上海硅酸盐研究所|硅酸盐所,上海硅酸盐所,上硅所|上海
cas-siim|中国科学院沈阳计算技术研究所|沈阳计算所,沈阳计算技术所|辽宁 · 沈阳
cas-siip|中国科学院成都计算机应用研究所|成都计算所,成都计算机所,成都计算机应用所|四川 · 成都
cas-sinano|中国科学院苏州纳米技术与纳米仿生研究所|苏州纳米所,苏纳所,苏州纳米,纳米技术与纳米仿生学院|江苏 · 苏州|ustc
cas-sinap|中国科学院上海应用物理研究所|上海应物所,上海应用物理所,应物所|上海
cas-siom|中国科学院上海光学精密机械研究所|上光所,上海光机所,上海光机|上海
cas-simit|中国科学院上海微系统与信息技术研究所|微系统所,上海微系统所,上微所,微系统与信息技术所|上海
cas-sitp|中国科学院上海技术物理研究所|技物所,上海技物所,上海技术物理所|上海
cas-sibet|中国科学院苏州生物医学工程技术研究所|苏州医工所,苏州医工,医工所|江苏 · 苏州|ustc
cas-isl|中国科学院青海盐湖研究所|青海盐湖所,盐湖所,中科院盐湖所|青海 · 西宁
cas-sxcc|中国科学院山西煤炭化学研究所|山西煤化所,煤化所,山西煤炭所|山西 · 太原
cas-whrsm|中国科学院武汉岩土力学研究所|武汉岩土所,岩土所,武汉岩土力学所|湖北 · 武汉
cas-xiopm|中国科学院西安光学精密机械研究所|西光所,西安光机所,西安光机|陕西 · 西安
cas-xjipc|中国科学院新疆理化技术研究所|新疆理化所,新疆理化,新疆理化技术所|新疆 · 乌鲁木齐
cas-cigit|中国科学院重庆绿色智能技术研究院|重庆院,重庆绿色智能院,重庆绿色智能技术院,重庆绿智院|重庆`;

const ucasCampus: University = {
  id: 'ucas', name: '中国科学院大学（校部）', aliases: ['国科大', '国科大校部', '国科大校本部', 'UCAS', '雁栖湖', '玉泉路'],
  province: '北京', color: '#205B65', tier: 'ucas', rank: null, referenceRank: false,
};
const pinyin = new Intl.Collator('zh-CN-u-co-pinyin');
const rankGroup = (school: University) => school.rank === null ? 2 : school.referenceRank ? 1 : 0;
const rankedUniversities = [
  ...decode(project985, '985'),
  ...decode(project211, '211'),
  ...decode(doubleFirstClass, 'double-first-class'),
].sort((a, b) =>
  rankGroup(a) - rankGroup(b) ||
  (a.rank ?? 0) - (b.rank ?? 0) ||
  pinyin.compare(a.name, b.name),
);
const institutes = casInstitutes.split('\n').map((row): University => {
  const [id, name, aliases, province, admissions] = row.split('|');
  return { id, name, aliases: aliases.split(','), province, color: ucasCampus.color, tier: 'ucas',
    rank: null, referenceRank: false, admissions: admissions === 'ustc' ? 'ustc' : undefined };
}).sort((a, b) => pinyin.compare(a.name, b.name));
const aerospaceInstitutes = decode(`calt|中国运载火箭技术研究院|中国运载火箭研究院,运载火箭研究院,航天一院,一院,航天科技一院,中国航天科技集团第一研究院,CALT|北京|273C6E|-
casic-10|中国航天科工集团第十研究院|航天十院,十院,中国航天科工十院,航天江南,贵州航天,061基地,科工十院|贵州 · 贵阳|273C6E|-`, 'institute');
export const universities = [...rankedUniversities, ucasCampus, ...institutes, ...aerospaceInstitutes];
export const findUniversity = (id: string) => universities.find((university) => university.id === id);
export const findMajor = (id: string) => majors.find((major) => major.id === id);
export const feedPath = (major: string, university: string) => `/majors/${major}/${university}`;
export function matchesUniversity(university: University, query: string) {
  const normalize = (value: string) => value.normalize('NFKC').toLowerCase();
  const searchable = normalize([university.name, ...university.aliases, university.province, university.id].join(' '));
  return normalize(query).trim().split(/\s+/).every((word) => {
    const term = word.replace(/(?:(?:壮族|回族|维吾尔)?自治区|省|市)$/, '') || word;
    return searchable.includes(term);
  });
}
