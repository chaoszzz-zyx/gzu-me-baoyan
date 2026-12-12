# 图片替换与来源

图片存放于本目录。将新图替换到对应路径，提交到 GitHub 后由 Pages 工作流重新构建。若同一个名称存在多个扩展名，站点按 `.webp` → `.jpg` → `.jpeg` → `.png` → `.svg` 的顺序读取。替换原图时，可以覆盖同名文件，或使用优先级更高的扩展名。浏览器仍显示旧图时，刷新缓存。

| 位置 | 文件名（相对于本目录） | 建议 |
| --- | --- | --- |
| 雪景封面书法 | `gate-snow-bg.jpg`，可用 `gate-snow-bg.webp` 覆盖 | 使用白底图，把书法放在画面中央。页面叠加动态雪花，进入按钮独立显示在书法下方。 |
| 学院首页 | `gzu-me-bg.jpg`，可用 `gzu-me-bg.webp` 覆盖 | 横幅，建议宽度 1500 像素以上，建筑主体偏中或偏右。 |
| 高校校徽 | `universities/logos/<高校ID>.svg`，例如 `universities/logos/zju.svg` | 方形、透明底。国科大分类优先读取单位专属图片，其次读取 `universities/logos/ucas.png`。 |
| 高校封面 | `universities/banners/<高校ID>.jpg`，例如 `universities/banners/cas-sia.jpg` | 宽幅校园照，建议宽度 1500 像素。国科大分类缺少独立封面时使用 `universities/banners/ucas.jpg`。 |
| 微信支付收款码 | `donate-wechat.png` | 用完整 PNG 原图覆盖，保留二维码四周留白。 |
| 支付宝收款码 | `donate-alipay.jpg` | 用完整 JPEG 原图覆盖，保留二维码四周留白。 |

常用高校 ID：`gzu` 贵州大学、`zju` 浙江大学、`hit` 哈尔滨工业大学、`xjtu` 西安交通大学、`hust` 华中科技大学、`sjtu` 上海交通大学、`hnu` 湖南大学、`cqu` 重庆大学、`scu` 四川大学、`nwpu` 西北工业大学、`thu` 清华大学、`bit` 北京理工大学、`buaa` 北京航空航天大学、`tju` 天津大学、`dlut` 大连理工大学、`seu` 东南大学、`scut` 华南理工大学。完整清单见 [高校目录](../../lib/catalog.ts)。

## 素材与院校目录来源

- 雪景封面使用用户提供的白底竖版书法原图（575 × 1024），原文件按字节保存。
- 首页校园图为贵州大学花溪西校区励行楼的 3034 × 1280 实景。来源为 [贵州大学机械工程学院官网首页轮播](https://mech.gzu.edu.cn/) 和 [原始照片](https://mech.gzu.edu.cn/_upload/article/images/74/6d/f5cf845d4f38b15bd521547bfb69/18b8ef19-d529-4c4e-9994-81293c420b28.jpg)。
- 原始校徽来自 [China Universities 2026 校徽资料](https://github.com/Magicdover/China-Universities-2026/tree/419bdc7ce6956fc88c2b70b3979f170b6666f111/assets)。原标识归各高校所有。替代图的配色参考校徽及高校视觉标识，各学校标准色以校方公布的规范为准。公开使用校徽和校园照片前，请确认原作者或校方的授权。
- 高校目录采用 39 所 985 和 77 个纯 211 条目的常见统计口径，中国地质大学、中国矿业大学、中国石油大学及华北电力大学分别按两地列出。参考 [教育部立项名单](https://www.moe.gov.cn/srcsite/A22/s7065/200512/t20051223_82762.html) 及 [上海交大教育集团 116 项名单](https://www.edu-sjtu.cn/ArticleDetail?ArticleGuid=910786D6-E52A-4097-AD52-C0ABABA214C2)。
- 选择器采用 2026 软科中国大学总榜名次，单科高校按主榜参考名次并入。同一名次先列主榜院校，再按校名拼音排序。华北电力大学保定条目沿用校本部名次。中央音乐学院列入艺术类名单，国防科技大学、海军军医大学及空军军医大学也没有可比较的总榜名次，四所学校均排在榜尾。见 [软科中国大学总榜](https://www.shanghairanking.cn/rankings/bcur/202610)、[软科排名方法](https://www.shanghairanking.cn/methodology/bcur/2026) 和 [软科艺术类高校名单](https://www.shanghairanking.cn/rankings/bcur/202630)。
- 「国科大」在 116 个原有院校之后展示校部和 55 家泛工科研究所及科研培养单位。研究所专属校徽和封面独立查找，任一素材缺失时使用对应的国科大素材。例如添加 `universities/logos/cas-sia.png` 可单独替换沈阳自动化所校徽。金属所等 6 个中科大招生的单位收录于同一浏览分类，并在界面标注招生渠道。[国科大 2027 招生目录](https://admission.ucas.ac.cn/info/ZhaoshengDanwei/9e780c52-baf5-4020-b453-bc4510579559) · [中科大推免公示](https://xspt.ustc.edu.cn/xxgs/tmsLq)
- `ucas.png` 使用国科大官网下载包中的蓝色方形校徽原图。封面 `ucas.jpg` 为国科大发布的雁栖湖校区钟楼与广场实景。[国科大官方标识下载与使用声明](https://www.ucas.ac.cn/zyxz/317e89147f454990bb5cf8df9724e1d8.htm) · [中国科学院大学发布的校园照片](https://m.thepaper.cn/newsDetail_forward_29295763)
- `cas-sia` 校徽与封面来自沈阳自动化研究所官网，封面为创新路所区正门。[沈阳自动化研究所园区风貌与标识](https://sia.cas.cn/cxwh/)
- 自动化所（`cas-ia`）、金属所（`cas-imr`）、宁波材料所（`cas-nimte`）与深先院（`cas-siat`）使用各单位公开文件封面的专属标识与园区照片。[自动化所](https://ia.cas.cn/xxggk/xxgksy/ysjs/202504/P020250418327184161951.pdf#page=1) · [金属所](https://imr.cas.cn/xxgk/xxgkml/czjf_xxgk/ysjs_xxgk/202308/P020251226767901712157.pdf#page=1) · [宁波材料所](https://www.nimte.ac.cn/xxgk/gzlr/budget/202504/P020250418597347488572.pdf#page=1) · [深先院](https://siat.cas.cn/ysjs/202412/P020241224567621308751.pdf#page=1)
- 两张收款码按原文件字节保存，弹窗保留原始比例。将 `content/site.json` 中的 `donateEnabled` 改为 `false` 可隐藏主页入口。图片保留在静态目录时，仍可通过文件地址访问。

## 国科大与科研院所素材

全站目录为 **174 个条目**。以下 58 个国科大及科研院所条目中，**56 个有独立实景封面，54 个有独立徽标**。计入原有 116 张高校封面，全站共有 **172 张独立实景封面**。

同一单位的徽标和封面独立查找。国科大分类缺图时使用国科大校徽或雁栖湖校区实景，东海研究站缺少专属徽标时沿用声学所所徽。科研院所缺图时使用通用院所图标或建筑线稿。素材来源链接用于核对图像主体和权属，公开部署前请按来源所示授权条件使用。宽度低于 1000 像素的实景在表中注明，保留原始清晰度。

- 中国运载火箭技术研究院以「科研院所」收录，常用简称为「航天一院」和「CALT」。[中国运载火箭技术研究院](https://calt.spacechina.com/) · [标识权属声明](https://calt.spacechina.com/n485/n532/index.html)
- 中国航天科工集团第十研究院以「科研院所」收录，常用简称为「航天十院」「航天江南」和「061基地」。[研招网院校介绍](https://yzst.chsi.com.cn/sch/viewBulletin--infoId-708521472%2CcategoryId-486509%2CschId-368496%2Cmindex-12.dhtml) · [贵州广播电视台更名公告](https://www.gzstv.com/a/9357d66c199e4e5e990b0157f516f2be)

| 院所 | ID | 独立徽标与来源 | 独立封面主体与来源 |
| --- | --- | --- | --- |
| 中国科学院大学（校部） | `ucas` | [徽标](https://www.ucas.ac.cn/zyxz/317e89147f454990bb5cf8df9724e1d8.htm) | 雁栖湖校区钟楼及广场 · [照片来源](https://m.thepaper.cn/newsDetail_forward_29295763) |
| 国家纳米科学中心 | `cas-ncnst` | [徽标](https://nanoctr.cas.cn/) | 国家纳米科学中心主园区 · [照片来源](https://english.cas.cn/work-with-cas/campus/beijing/) |
| 中国科学院半导体研究所 | `cas-isem` | [徽标](https://www.glgyzn.com/en) | 园区入口 · [照片来源](https://talent.sciencenet.cn/index.php?s=Info%2Findex%2Fid%2F24694) |
| 中国科学院成都计算机应用研究所 | `cas-siip` | 整体转制后的 [中科信息 CASIT 徽标](https://www.casit.com.cn/) | 未取得可用的独立实景，使用国科大封面 |
| 中国科学院重庆绿色智能技术研究院 | `cas-cigit` | [徽标](https://cigit.cas.cn/xxgk/yjsgk/202607/P020260731635055521992.pdf#page=1) | 科研楼外景 · [照片来源](https://cigit.cas.cn/xxgk/yjsgk/202607/P020260731635055521992.pdf#page=1) |
| 中国科学院大连化学物理研究所 | `cas-dicp` | [徽标](https://m.baike.com/wikiid/1897973820269770014) | 园区门牌与科研楼 · [照片来源](https://www.dicp.ac.cn/xwdt/ttxw/) |
| 中国科学院电工研究所 | `cas-iee` | [徽标](https://www.iee.ac.cn/dgsgk/xxbs/) | 研究所主园区 · [照片来源](https://english.cas.cn/work-with-cas/campus/beijing/) |
| 中国科学院福建物质结构研究所 | `cas-fjirsm` | [徽标](https://m.baike.com/wikiid/4554561846114737434) | 海西研究院园区航拍 · [照片来源](https://fjirsm.cas.cn/gkjs/wgsfm/) |
| 中国科学院赣江创新研究院 | `cas-gia` | [徽标](https://gia.cas.cn/) | 园区东门 · [照片来源](https://english.cas.cn/work-with-cas/campus/jiangxi/) |
| 中国科学院高能物理研究所 | `cas-ihep` | [徽标](https://www.ihep.cas.cn/) | 园区建筑外景 · [照片来源](https://english.ihep.cas.cn/nw/pavg/vd/) |
| 中国科学院工程热物理研究所 | `cas-iet` | [徽标](https://iet.cas.cn/info/ndbg/202604/P020260417324695700343.pdf#page=1) | 研究所入口 · [照片来源](https://sse.ucas.ac.cn/index.php/zh/xyxw/257-2024-03-11-13-14-48) |
| 中国科学院工业人工智能研究所 | `cas-iaii` | [徽标](https://iaii.cas.cn/) | 科研楼与所名石 · [照片来源](https://iaii.cas.cn/mtfc/202605/t20260521_8207524.html) |
| 中国科学院光电技术研究所 | `cas-ioe` | [徽标](https://exhibitors.cioe.cn/jtycn/zs55783.html) | 办公楼外景（800 px） · [照片来源](https://www.ioe.ac.cn/test/) |
| 中国科学院广州能源研究所 | `cas-giec` | [徽标](http://giec.cas.cn/xxgk2016/xxgkxndbg2016/202608/P020260807529483444575.pdf#page=1) | 科研楼外景 · [照片来源](http://giec.cas.cn/yjsgk2016/ysfm2016/201604/t20160422_4588921.html) |
| 中国科学院国家空间科学中心 | `cas-nssc` | [徽标](https://www.stsbeijing.org/contents/29264) | 怀柔园区实景 · [照片来源](https://english.cas.cn/work-with-cas/campus/beijing/) |
| 中国科学院国家授时中心 | `cas-ntsc` | [徽标](https://ntsc.cas.cn/dwgk/xxbs/) | 园区大门 · [照片来源](https://www.cnr.cn/sxpd/c/20250110/t20250110_527037224.shtml) |
| 中国科学院过程工程研究所 | `cas-ipe` | [徽标](https://ipe.cas.cn/) | 科研楼外景 · [照片来源](https://map.baidu.com/place/4f25b1ead3b074256c3e1bf0) |
| 中国科学院合肥物质科学研究院 | `cas-hfips` | [徽标](https://hf.cas.cn/) | 科学岛科研楼与所名石 · [照片来源](https://www.eeban.com/thread-240485-1-1.html) |
| 中国科学院计算机网络信息中心 | `cas-cnic` | [徽标](https://datatrusted.cn/platform/detail/6884a520471aeb402bdad4fa) | 科研楼外景 · [照片来源](https://finance.sina.com.cn/wm/2026-05-27/doc-inhzhxzw0938615.shtml) |
| 中国科学院计算技术研究所 | `cas-ict` | [徽标](https://logo800.cn/shiliangtu-3750.html) | 科研楼外景 · [照片来源](https://www.cnky.cn/dingbit/zkyjsjsyjs/01.html) |
| 中国科学院金属研究所 | `cas-imr` | [徽标](https://imr.cas.cn/xxgk/xxgkml/czjf_xxgk/ysjs_xxgk/202308/P020251226767901712157.pdf#page=1) | 园区主楼 · [照片来源](https://imr.cas.cn/xxgk/xxgkml/czjf_xxgk/ysjs_xxgk/202308/P020251226767901712157.pdf#page=1) |
| 中国科学院近代物理研究所 | `cas-imp` | [徽标](https://impcas.ac.cn/) | 兰州园区主楼入口 · [照片来源](https://english.imp.cas.cn/about/multimedia/images/202202/t20220217_300930.html) |
| 中国科学院精密测量科学与技术创新研究院 | `cas-apm` | [徽标](https://sciforum.net/event/ICMMP2026) | 院区综合楼 · [照片来源](https://apm.cas.cn/ykjs/yqgk/) |
| 中国科学院空间应用工程与技术中心 | `cas-csu` | [徽标](https://csu.cas.cn/) | 怀柔园区实景 · [照片来源](https://english.cas.cn/work-with-cas/campus/beijing/) |
| 中国科学院空天信息创新研究院 | `cas-air` | [徽标](https://hkurs.hku.hk/projects.html) | 院区门牌与主楼 · [照片来源](https://aircas.ac.cn/ykjs/yqgk/) |
| 中国科学院兰州化学物理研究所 | `cas-licp` | [徽标](https://licp.cas.cn/) | 办公楼外景 · [照片来源](http://licp.cas.cn/sy2018/xxgk/yjsgk/202508/P020250820648371257207.pdf#page=1) |
| 中国科学院理化技术研究所 | `cas-ipc` | [徽标](https://www.serlng.com/) | 园区正门 · [照片来源](https://english.cas.cn/work-with-cas/campus/beijing/) |
| 中国科学院力学研究所 | `cas-imech` | [徽标](https://ccsm2024.yiyum.com/?mid=963&sid=3777&v=100) | 科研楼外景 · [照片来源](https://imech.cas.cn/about/snfg/zgcyq/) |
| 中国科学院南京天文光学技术研究所 | `cas-niaot` | [徽标](https://english.cas.cn/research/institutes/) | 园区标识与科研楼（577 px） · [照片来源](https://niaot.cas.cn/gkjj/ysfm/) |
| 中国科学院宁波材料技术与工程研究所 | `cas-nimte` | [徽标](https://www.nimte.ac.cn/xxgk/gzlr/budget/202504/P020250418597347488572.pdf#page=1) | 园区实景（864 px） · [照片来源](https://www.nimte.ac.cn/xxgk/gzlr/budget/202504/P020250418597347488572.pdf#page=1) |
| 中国科学院青岛生物能源与过程研究所 | `cas-qibebt` | [徽标](https://english.cas.cn/research/institutes/) | 科研楼与园区门牌 · [照片来源](https://qibebt.cas.cn/yqfm/index_3.html) |
| 中国科学院青海盐湖研究所 | `cas-isl` | [徽标](https://isl.cas.cn/) | 科研主楼与园区标识 · [照片来源](https://www.stdaily.com/web/gdxw/2025-08/08/content_382628.html) |
| 中国科学院软件研究所 | `cas-iscas` | [徽标](https://www.iscas.ac.cn/) | 研究所门牌与科研楼 · [照片来源](https://english.cas.cn/work-with-cas/campus/beijing/) |
| 中国科学院山西煤炭化学研究所 | `cas-sxcc` | [徽标](https://sxicc.cas.cn/) | 园区全景 · [照片来源](https://english.cas.cn/work-with-cas/campus/shanxi/) |
| 中国科学院上海高等研究院 | `cas-sari` | [徽标](https://sari.cas.cn/info/ysndbg/202608/P020260810345865458358.pdf#page=1) | 科研楼外景 · [照片来源](https://sari.cas.cn/lshx/news/zhxw/) |
| 中国科学院上海光学精密机械研究所 | `cas-siom` | [徽标](https://english.cas.cn/research/institutes/) | 园区科研楼 · [照片来源](https://siom.cas.cn/xlzt/sq55/) |
| 中国科学院上海硅酸盐研究所 | `cas-sic` | [徽标](https://www.sic.cas.cn/xxgk/yjsgk/202508/P020250820554468820135.pdf#page=1) | 园区正门 · [照片来源](https://www.sic.cas.cn/gkjj/ysfm/) |
| 中国科学院上海技术物理研究所 | `cas-sitp` | [徽标](https://english.cas.cn/research/institutes/disciplines/mathematics-and-physics/) | 园区入口 · [照片来源](https://tctiger.com/?thread-243-114.html) |
| 中国科学院上海微系统与信息技术研究所 | `cas-simit` | [徽标](https://english.cas.cn/research/institutes/) | 园区正门 · [照片来源](https://sim.cas.cn/dj/) |
| 中国科学院上海应用物理研究所 | `cas-sinap` | [徽标](https://www.chemsoc.org.cn/news/internal/a1031.html) | 主园区入口 · [照片来源](https://english.cas.cn/work-with-cas/campus/shanghai/) |
| 中国科学院深海科学与工程研究所 | `cas-idsse` | [徽标](https://english.cas.cn/research/institutes/) | 园区门牌与科研楼 · [照片来源](https://english.cas.cn/work-with-cas/campus/hainan/) |
| 中国科学院深圳先进技术研究院 | `cas-siat` | [徽标](https://siat.cas.cn/ysjs/202412/P020241224567621308751.pdf#page=1) | 园区实景 · [照片来源](https://siat.cas.cn/ysjs/202412/P020241224567621308751.pdf#page=1) |
| 中国科学院沈阳计算技术研究所 | `cas-siim` | 未核实独立标识，使用国科大校徽 | 未取得可用的独立实景，使用国科大封面 |
| 中国科学院沈阳自动化研究所 | `cas-sia` | [徽标](https://sia.cas.cn/cxwh/) | 创新路所区正门 · [照片来源](https://sia.cas.cn/cxwh/) |
| 中国科学院声学研究所 | `cas-ioa` | [徽标](https://baike.so.com/doc/3978998-4174992.html) | 中关村园区 DSP 楼 · [照片来源](https://ioa.cas.cn/skjj/ysfm/) |
| 中国科学院声学研究所东海研究站 | `cas-ioa-east` | 未确认站级独立徽标，使用声学所所徽 | 嘉定园区科研楼（780 px） · [照片来源](https://www.shal.ac.cn/news/kyxs/202012/t20201231_205872.html) |
| 中国科学院苏州纳米技术与纳米仿生研究所 | `cas-sinano` | [徽标](https://www.gaoxiaojob.com/company/detail/12113.html) | 园区主楼 · [照片来源](https://www.skaln.com/kehuanli/202112/1426.html) |
| 中国科学院苏州生物医学工程技术研究所 | `cas-sibet` | [徽标](https://www.logo9.net/works/12573.html) | 园区主楼 · [照片来源](https://sibet.cas.cn/yjsjy2020/zsxx_169599/202506/t20250619_7872324.html) |
| 中国科学院微电子研究所 | `cas-ime` | [徽标](https://www.zhaopin.com/jobdetail/CC000551140J40806295307.htm) | 园区正门 · [照片来源](https://www.gaoxiaojob.com/zhaopin/zt/zgkxywdzyjs2023/index.html) |
| 中国科学院微小卫星创新研究院 | `cas-microsat` | [徽标](https://www.microsate.com/xxgka/ysjsgk/202405/P020240520589310476319.pdf#page=1) | 院区主楼与题字石 · [照片来源](https://www.microsate.com/xxgka/ysjsgk/202405/P020240520589310476319.pdf#page=1) |
| 中国科学院武汉岩土力学研究所 | `cas-whrsm` | [徽标](https://whrsm.cas.cn/xwdt2020/hyzl_168102/202607/P020260723639132058492.pdf#page=2) | 院区入口 · [照片来源](https://english.cas.cn/work-with-cas/campus/hubei/) |
| 中国科学院西安光学精密机械研究所 | `cas-xiopm` | [徽标](https://english.cas.cn/research/institutes/cities/xian/) | 园区正门 · [照片来源](https://english.cas.cn/work-with-cas/campus/shaanxi/) |
| 中国科学院新疆理化技术研究所 | `cas-xjipc` | [徽标](https://xjipc.cas.cn/gaikuang/sjsbxt/) | 科研楼外景 · [照片来源](https://english.cas.cn/work-with-cas/campus/xinjiang/) |
| 中国科学院信息工程研究所 | `cas-iie` | [徽标](https://ascii-iie.github.io/Seminar/231229-%E7%9F%A5%E8%AF%86%E7%BC%96%E8%BE%91-%E6%9D%8E%E8%B1%AA.pdf#page=1) | 园区门牌与科研楼 · [照片来源](https://www.eeban.com/thread-241619-1-1.html) |
| 中国科学院长春光学精密机械与物理研究所 | `cas-ciomp` | [徽标](https://exhibitors.cioe.cn/jtycn/zs63233.html) | 园区门牌与科研楼（908 px） · [照片来源](https://jilin.eol.cn/jlgd/202510/t20251021_2695368.shtml) |
| 中国科学院自动化研究所 | `cas-ia` | [徽标](https://ia.cas.cn/xxggk/xxgksy/ysjs/202504/P020250418327184161951.pdf#page=1) | 园区主楼 · [照片来源](https://ia.cas.cn/xxggk/xxgksy/ysjs/202504/P020250418327184161951.pdf#page=1) |
| 中国运载火箭技术研究院 | `calt` | 未取得可使用的独立院徽，显示通用院所图标 | 研究院大门 · [照片来源](https://www.ourchinastory.com/en/16037/The-China-Academy-of-Launch-Vehicle-Technology-was-established) |
| 中国航天科工集团第十研究院 | `casic-10` | 未确认十院独立院徽，显示通用院所图标 | 贵阳园区所属江南机电设计研究所科研楼 · [照片来源](https://www.sohu.com/a/707496497_121124036) |

## 高校封面覆盖与来源

以下是原有 **116 个 985 / 211 条目** 的独立实景封面来源。每张均为宽度至少 1000 像素的横向照片，部分图片经裁切以便在横幅内呈现校门或地标主体。国科大及科研院所的独立素材与回退规则见上文。

116 个条目均已有实景，站点仍支持图片缺失时自动显示校色与建筑线稿。

Wikimedia Commons 图片按文件页所示许可使用，作者与许可信息列在来源栏。其它照片的权利归原作者或发布机构，转载条件请以对应来源为准。

| 高校 | 本地封面 | 拍摄主体 | 来源 |
| --- | --- | --- | --- |
| 清华大学 | thu.jpg | 清华园二校门 | [dotdotnews.com](https://www.dotdotnews.com/a/202312/29/AP658eb6dbe4b07371379c4322.html) |
| 北京大学 | pku.jpg | 燕园西校门 | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File%3AWest_Gate_of_Peking_University.jpg) · 維基小霸王 · [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) |
| 浙江大学 | zju.jpg | 紫金港校区三拱校门（已裁切） | [edp.zju.edu.cn](https://edp.zju.edu.cn/executive/31) |
| 上海交通大学 | sjtu.jpg | 徐汇校区华山路老校门 | [sjtu.edu.cn](https://www.sjtu.edu.cn/resource/upload/202603/20260305_181038_563.jpg) |
| 复旦大学 | fdu.jpg | 邯郸校区光华楼（已裁切） | [学校官网](https://www.fudan.edu.cn/) |
| 南京大学 | nju.jpg | 鼓楼校区北大楼 | [thepaper.cn](https://www.thepaper.cn/newsDetail_forward_12764124) |
| 中国科学技术大学 | ustc.jpg | 东校区校门 | [touch.travel.qunar.com](https://touch.travel.qunar.com/comment/10158411187?bd_source=hao123) |
| 武汉大学 | whu.jpg | 国立武汉大学牌坊 | [sohu.com](https://www.sohu.com/a/910371324_121106908) |
| 华中科技大学 | hust.jpg | 南大门及校名石（已裁切） | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:%E5%8D%8E%E7%A7%91%E6%A0%A1%E9%97%A8.JPG) · Glrain · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| 西安交通大学 | xjtu.jpg | 兴庆校区校门与校名墙（已裁切） | [x.com](https://x.com/xjtuofficial) |
| 北京航空航天大学 | buaa.jpg | 沙河校区校门 | [ev.buaa.edu.cn](https://ev.buaa.edu.cn/__local/5/33/C4/0BB390CCCA4A870D35B80D40550_9F27B4F1_1CC31.jpg) |
| 哈尔滨工业大学 | hit.jpg | 哈尔滨工业大学主楼 | [sohu.com](https://www.sohu.com/na/447745385_120959872) |
| 中山大学 | sysu.jpg | 广州南校园南门牌坊 | [学校官网](https://www.sysu.edu.cn/zdkd1/xyfg1.htm) |
| 北京理工大学 | bit.jpg | 中关村校区校门 | [english.bit.edu.cn](https://english.bit.edu.cn/2023-09/20/c_933508.htm) |
| 东南大学 | seu.jpg | 四牌楼校区大礼堂 | [zggx100.com](https://www.zggx100.com/sys-nd/11465.html) |
| 四川大学 | scu.jpg | 望江校区北大门 | [学校官网](https://www.scu.edu.cn/whcd/yxzy/xyfj.htm) |
| 中国人民大学 | ruc.jpg | 中国人民大学校门 | [fx361.com](https://www.fx361.com/page/2017/0409/16037619.shtml) |
| 同济大学 | tongji.jpg | 四平路校区正门 | [k.sina.cn](https://k.sina.cn/article_7035214435_p1a354da6300100hwcn.html?from=travel) |
| 北京师范大学 | bnu.jpg | 海淀校区校门 | [sohu.com](https://www.sohu.com/a/776623473_121124318) |
| 天津大学 | tju.jpg | 卫津路校区北洋大学堂纪念门 | [tju.edu.cn](https://tju.edu.cn/tdgk/tdxq/wjlxq.htm) |
| 南开大学 | nku.jpg | 八里台校区东门 | [ltxc.nankai.edu.cn](https://ltxc.nankai.edu.cn/2023/0927/c748a521228/page.htm) |
| 山东大学 | sdu.jpg | 中心校区南门 | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File%3AShandong_university_central_campus_south_gate_2012_03.jpg) · Rolfmueller · [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) |
| 西北工业大学 | nwpu.jpg | 长安校区南门 | [en.nwpu.edu.cn](https://en.nwpu.edu.cn/info/1175/4181.htm) |
| 中国农业大学 | cau.jpg | 东校区历史石拱门 | [sohu.com](https://www.sohu.com/a/937716472_749000) |
| 厦门大学 | xmu.jpg | 思明校区嘉庚建筑群 | [学校官网](https://www.xmu.edu.cn/sdgl/xyfg.htm) |
| 吉林大学 | jlu.jpg | 中心校区东门 | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:%E5%90%89%E6%9E%97%E5%A4%A7%E5%AD%A6%E4%B8%AD%E5%BF%83%E6%A0%A1%E5%8C%BA%E4%B8%9C%E9%97%A82012.jpg) · 董辰兴 · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| 中南大学 | csu.jpg | 中南大学校本部牌坊 | [sohu.com](https://www.sohu.com/a/917073199_407274) |
| 大连理工大学 | dlut.jpg | 凌水校区校名石 | [学校官网](https://www.dlut.edu.cn/xxgk/xyfg.htm) |
| 华东师范大学 | ecnu.jpg | 中北校区正门 | [news.sina.com.cn](https://news.sina.com.cn/c/2021-07-05/doc-ikqcfnca5005730.shtml) |
| 湖南大学 | hnu.jpg | 岳麓书院大门 | [fx.xwapp.moe.gov.cn](https://fx.xwapp.moe.gov.cn/article/202309/6506c9e33ad1d8118c6f10c4.html) |
| 华南理工大学 | scut.jpg | 五山校区旧国立中山大学石牌正门牌坊 | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:%E4%B8%AD%E5%B1%B1%E5%A4%A7%E5%AD%A6%E7%9F%B3%E7%89%8C%E6%97%A7%E5%9D%80%E5%BB%BA%E7%AD%91-%E6%AD%A3%E9%97%A8%E7%89%8C%E5%9D%8A%E6%AD%A3%E9%9D%A2%28%E4%BF%AE%E5%A4%8D%E5%90%8E%29.jpg) · Kunwi · [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) |
| 电子科技大学 | uestc.jpg | 校园建筑与校名石 | [win3000.com](https://www.win3000.com/pic/2612_2.html) |
| 重庆大学 | cqu.jpg | A 区老校门 | [zhxg-yx.cqu.edu.cn](https://zhxg-yx.cqu.edu.cn/__local/6/ED/D8/AD42C37EE80723239432C13C6EB_C20BF27D_790D8.jpg) |
| 北京科技大学 | ustb.jpg | 学校主楼 | [学校官网](https://www.ustb.edu.cn/xxgk/xyfg/index.htm) |
| 上海财经大学 | sufe.jpg | 校园正门 | [学校官网](https://www.sufe.edu.cn/xxgk_13516/list.htm) |
| 南京理工大学 | njust.jpg | 校园历史地标二道门 | [applyforchina.com](https://applyforchina.com/universities/nanjing-university-of-science-and-technology/) |
| 南京航空航天大学 | nuaa.jpg | 明故宫校区中山东路校门 | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File%3ANanjing_University_of_Aeronautics_and_Astronautics_%28Gate_on_Zhongshan_E._Rd.%29.jpg) · SSYoung · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| 东北大学 | neu.jpg | 南湖校区校门 | [finance.sina.com.cn](https://finance.sina.com.cn/jjxw/2026-06-24/doc-inienawa1558394.shtml) |
| 西安电子科技大学 | xdu.jpg | 西安电子科技大学校门 | [amap.com](https://www.amap.com/place/B001D08CGU) |
| 兰州大学 | lzu.jpg | 城关校区校门 | [gs.ifeng.com](https://gs.ifeng.com/c/8OlSxE2nhQ3) |
| 北京交通大学 | bjtu.jpg | 北京交通大学南门（已裁切） | [chinauinfo.com](https://chinauinfo.com/beijing-jiaotong-university.html) |
| 华东理工大学 | ecust.jpg | 徐汇校区校门与校名石 | [sohu.com](https://www.sohu.com/a/943372125_121124316) |
| 中央财经大学 | cufe.jpg | 校园校名石与入口 | [amap.com](https://www.amap.com/place/B0FFFDCTTI) |
| 哈尔滨工程大学 | hrbeu.jpg | 哈军工风格校园主楼 | [学校官网](https://www.hrbeu.edu.cn/xxgk/xxjj1.htm) |
| 郑州大学 | zzu.jpg | 主校区校门与主楼 | [学校官网](https://www.zzu.edu.cn/xxgk/xxjj.htm) |
| 华中农业大学 | hzau.jpg | 学校主门 | [学校官网](https://www.hzau.edu.cn/xxgk/xxjj.htm) |
| 苏州大学 | suda.jpg | 苏州大学校门 | [eduego.com](https://www.eduego.com/school72/tuji/397.html) |
| 东北师范大学 | nepu.jpg | 东北师范大学校门 | [sohu.com](https://www.sohu.com/a/826262761_121123683) |
| 西南交通大学 | swjtu.jpg | 犀浦校区校门 | [学校官网](https://www.swjtu.edu.cn/info/1782/157502.htm) |
| 北京邮电大学 | bupt.jpg | 北京邮电大学校门 | [dmxcute.fun](https://dmxcute.fun/) |
| 中国海洋大学 | ouc.jpg | 鱼山校区校门 | [sohu.com](https://www.sohu.com/a/758066101_726570) |
| 江南大学 | jiangnan.jpg | 江南大学校门 | [coatings.jiangnan.edu.cn](https://coatings.jiangnan.edu.cn/) |
| 华中师范大学 | ccnu.jpg | 华中师范大学校门 | [sohu.com](https://www.sohu.com/a/679180921_121118938) |
| 武汉理工大学 | whut.jpg | 武汉理工大学校门 | [whzdxy.com](https://whzdxy.com/web/site/zdjy/c31/index.html) |
| 南京农业大学 | njau.jpg | 南京农业大学校门 | [feeds-drcn.cloud.huawei.com.cn](https://feeds-drcn.cloud.huawei.com.cn/landingpage/latest?appid=hwbrowser&channel=HW_TRENDING&cpid=666&ctype=news&docid=10512032a81560e3dd99a481ff8fb474aa9ba7e&dy_scenario=relate&emuiver=&r=CN&sdkVersion=&tn=c865c1c3b715d5258041acd6bd104f7d92e2678012d938019de906f59770c859&to_app=hwbrowser) |
| 中国地质大学（武汉） | cug.jpg | 未来城校区公共教学楼 | [学校官网](https://www.cug.edu.cn/xxgk/xyfj.htm) |
| 中国政法大学 | cupl.jpg | 中国政法大学校门 | [finance.sina.com.cn](https://finance.sina.com.cn/tech/roll/2023-09-28/doc-imzphfwf6248296.shtml) |
| 北京化工大学 | buct.jpg | 北京化工大学校名墙与主楼 | [eduego.com](https://www.eduego.com/school43/tuji/247.html) |
| 对外经济贸易大学 | uibe.jpg | 学校西门 | [学校官网](https://www.uibe.edu.cn/xywh/xymj/index.htm) |
| 中南财经政法大学 | zuel.jpg | 中南财经政法大学校门 | [chinauinfo.com](https://www.chinauinfo.com/zhongnan-university-of-economics-and-law.html) |
| 南京师范大学 | njnu.jpg | 随园校区历史建筑 | [学校官网](https://www.njnu.edu.cn/xxgk/xymj.htm) |
| 暨南大学 | jnu.jpg | 暨南大学拱形校门 | [eeban.com](https://www.eeban.com/thread-235079-1-1.html) |
| 上海大学 | shu.jpg | 上海大学校门与校名墙 | [chinauinfo.com](https://www.chinauinfo.com/shanghai-university.html) |
| 天津医科大学 | tmu.jpg | 天津医科大学校门 | [mbbsfromchina.com](https://mbbsfromchina.com/tianjin-medical-university/) |
| 西南大学 | swu.jpg | 西南大学校门 | [swu.edu.cn](https://swu.edu.cn/info/1044/1380.htm) |
| 中国石油大学（北京） | cupb.jpg | 中国石油大学（北京）校门 | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File%3ANorth_gate_of_China_University_of_Petroleum%2C_Beijing_%2820210823161150%29.jpg) · N509FZ · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| 河海大学 | hhu.jpg | 河海大学校门 | [alumni.hhu.edu.cn](https://alumni.hhu.edu.cn/main.htm) |
| 陕西师范大学 | snnu.jpg | 陕西师范大学校门 | [sxks114.com](https://www.sxks114.com/h-pd-33.html) |
| 北京中医药大学 | bucm.jpg | 北京中医药大学校门 | [en.wikipedia.org](https://en.wikipedia.org/wiki/Beijing_University_of_Chinese_Medicine) |
| 北京工业大学 | bjut.jpg | 北工大体育馆 | [学校官网](https://www.bjut.edu.cn/xxgk/xxjj1.htm) |
| 西南财经大学 | swufe.jpg | 光华校区校门 | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:SWUFE_-_%E5%85%89%E5%8D%8E%E9%97%A8.JPG) · Jorge swufe · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| 中国矿业大学 | cumt.jpg | 南湖校区图书馆 | [学校官网](https://www.cumt.edu.cn/xxgk/xywh/xyjs.htm) |
| 西北农林科技大学 | nwafu.jpg | 北校区校门 | [sohu.com](https://www.sohu.com/a/525446237_121118945) |
| 西北大学 | nwu.jpg | 长安校区北门 | [学校官网](https://www.nwu.edu.cn/xdsh/xyfg.htm) |
| 云南大学 | ynu.jpg | 云南大学校门 | [testdaily.cn](https://www.testdaily.cn/32164/) |
| 东华大学 | dhu.jpg | 东华大学校门与校名石 | [ugainian.com](https://www.ugainian.com/news/n-3521.html) |
| 中国石油大学（华东） | cup.jpg | 中国石油大学（华东）校门 | [eol.cn](https://www.eol.cn/shandong/sdgd/202405/t20240527_2612519.shtml) |
| 南昌大学 | ncu.jpg | 南昌大学校门 | [ruijie.com.cn](https://www.ruijie.com.cn/al/gj-wl/930240/) |
| 中国地质大学（北京） | cugb.jpg | 中国地质大学（北京）校门 | [cugb.edu.cn](https://www.cugb.edu.cn/mtdd/42944.jhtml) |
| 中国矿业大学（北京） | cumtb.jpg | 沙河校区大门 | [学校官网](https://www.cumtb.edu.cn/xyfc/xyfg.htm) |
| 福州大学 | fzu.jpg | 福州大学校门与校名石 | [chenlab-fzu.com](https://chenlab-fzu.com/) |
| 华南师范大学 | scnu.jpg | 华南师范大学校门 | [english.scnu.edu.cn](https://english.scnu.edu.cn/NEWS/ResearchTeaching/) |
| 北京外国语大学 | bfsu.jpg | 北京外国语大学拱门 | [cooperation.ucad.sn](https://cooperation.ucad.sn/programme-discover-china-pour-etudiants-internationaux) |
| 中央民族大学 | muc.jpg | 中央民族大学校门 | [sohu.com](https://www.sohu.com/a/527361712_121124347) |
| 合肥工业大学 | hfut.jpg | 屯溪路校区主楼 | [学校官网](https://www.hfut.edu.cn/) |
| 上海外国语大学 | sisu.jpg | 上海外国语大学世界语言博物馆 | [学校官网](https://www.shisu.edu.cn/) |
| 中国传媒大学 | cuc.jpg | 校园主楼 | [学校官网](https://www.cuc.edu.cn/xxgk/list.htm) |
| 北京林业大学 | bjfu.jpg | 北京林业大学校门 | [news.sina.com.cn](https://news.sina.com.cn/c/2020-10-29/doc-iiznezxr8796236.shtml) |
| 华北电力大学 | ncepu.jpg | 北京校部主楼 | [学校官网](https://www.ncepu.edu.cn/xxgk/index.htm) |
| 华北电力大学（保定） | ncepu-bd.jpg | 保定校区校门 | [sangfor.com.cn](https://www.sangfor.com.cn/case/1414) |
| 贵州大学 | gzu.jpg | 花溪西校区校门 | [学校官网](https://www.gzu.edu.cn/xyly/list.htm) |
| 广西大学 | gxu.jpg | 广西大学正门 | [gxu.edu.cn](https://www.gxu.edu.cn/info/1004/40121.htm) |
| 海南大学 | hainan.jpg | 海甸校区新南门 | [学校官网](https://www.hainanu.edu.cn/xywh/xyfw/hdxq.htm) |
| 中国药科大学 | cpu.jpg | 中国药科大学校门 | [k.sina.com.cn](https://k.sina.com.cn/article_6445647630_18030c70e00100babq.html) |
| 长安大学 | chd.jpg | 长安大学校名墙与主楼 | [cnbanxue.cacie.cn](https://cnbanxue.cacie.cn/institution/628.html) |
| 湖南师范大学 | hunnu.jpg | 湖南师范大学校门 | [hunnu.edu.cn](https://www.hunnu.edu.cn/info/1012/14434.htm) |
| 太原理工大学 | tyut.jpg | 太原理工大学校门与主楼 | [dlxy.tyut.edu.cn](https://dlxy.tyut.edu.cn/English/About.htm) |
| 安徽大学 | ahu.jpg | 磬苑校区南门 | [eduego.com](https://www.eduego.com/school81/tuji/433.html) |
| 河北工业大学 | hebut.jpg | 河北工业大学校门 | [zbcg.hebut.edu.cn](https://zbcg.hebut.edu.cn/index.htm) |
| 大连海事大学 | dlmu.jpg | 大连海事大学校门夜景 | [news.dlmu.edu.cn](https://news.dlmu.edu.cn/syjz/hdtp.htm) |
| 内蒙古大学 | imu.jpg | 内蒙古大学校区入口 | [zhaosheng.imu.edu.cn](https://zhaosheng.imu.edu.cn/info/1008/1108.htm) |
| 东北林业大学 | nefu.jpg | 学校正门 | [学校官网](https://www.nefu.edu.cn/xxgk/xyfg.htm) |
| 东北农业大学 | neau.jpg | 东北农业大学校门 | [jgxysyzx.neau.edu.cn](https://jgxysyzx.neau.edu.cn/jsdw.htm) |
| 辽宁大学 | lnu.jpg | 辽宁大学校门 | [econ.lnu.edu.cn](https://econ.lnu.edu.cn/) |
| 新疆大学 | xju.jpg | 红湖校区历史教学楼 | [学校官网](https://www.xju.edu.cn/) |
| 四川农业大学 | sicau.jpg | 四川农业大学校名石与校园入口 | [dagen.sicau.edu.cn](https://dagen.sicau.edu.cn/) |
| 石河子大学 | shzu.jpg | 校门校名墙与主楼 | [学校官网](https://www.shzu.edu.cn/66/list.htm) |
| 宁夏大学 | nxu.jpg | 宁夏大学主楼与广场 | [shiyizhang.com](https://www.shiyizhang.com/shiyiwenhua/416.shtml) |
| 延边大学 | ybu.jpg | 延边大学校门 | [70.ybu.edu.cn](https://70.ybu.edu.cn/info/1010/1258.htm) |
| 北京体育大学 | bsu.jpg | 学校西门雪景 | [学校官网](https://www.bsu.edu.cn/xysh/xyfg/index.htm) |
| 西藏大学 | utibet.jpg | 西藏大学校名墙与教学楼 | [map.baidu.com](https://map.baidu.com/place/9ee7cc7839e6f40d17c905a7) |
| 青海大学 | qhu.jpg | 青海大学南门 | [学校官网](https://www.qhu.edu.cn/xxgk/xyjg/index.htm) |
| 国防科技大学 | nudt.jpg | 长沙校区校门 | [youzy.cn](https://www.youzy.cn/news/detail?id=6a2947a5d73076482e656ece) |
| 海军军医大学 | navy-med.jpg | 海军军医大学校门 | [ao.smmu.edu.cn](https://ao.smmu.edu.cn/2019/0319/c426a4310/page.htm) |
| 空军军医大学 | air-med.jpg | 空军军医大学校门 | [sohu.com](https://www.sohu.com/a/461975475_348945) |
| 中央音乐学院 | ccom.jpg | 中央音乐学院主楼 | [学校官网](https://www.ccom.edu.cn/info/6281/238531.htm) |
