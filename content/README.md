# 网页端维护经验站

在 GitHub 打开 `content/` 下的文件，点击右上角的铅笔编辑。每个内容文件的最外层都是 `[ ... ]`，示例中的对象应追加在末尾的 `]` 之前，并用英文逗号与上一条隔开。保存提交后，可到 **Actions** 查看部署进度。更省事的方式是打开站内「分享经验 / 登记入面」，生成并复制 JSON，再将其中的 `author` 和 `post` 或 `shortlist` 对象放进对应文件。

## 1. 添加作者背景卡

把对象加到 `authors.json`。已有作者可重复使用原来的 ID。公开姓名可以用昵称，六项背景按获准公开的范围填写，可留空。身份用 `admitted` 显示「已上岸」印章，`preparing` 显示「努力中」，空字符串则隐藏身份。

~~~json
{
  "id": "example-author",
  "name": "小禾",
  "grade": "2023级",
  "avatar": "teal",
  "identity": "admitted",
  "destination": "浙江大学机械工程学院",
  "graduate_major": "机械工程",
  "undergrad_major": "机械设计制造及其自动化",
  "ranking": "3/118",
  "research": "负责样机传动设计与试验",
  "competitions": "省级机械创新设计竞赛二等奖"
}
~~~

`avatar` 可用 `teal`、`blue`、`rose`、`amber` 或 `violet`。如有同意公开的头像，把照片放进 `public/images/`，再为作者添加 `"photo": "/images/对应文件名.jpg"`。

## 2. 添加一篇面试经验

把对象加到 `posts.json`。每篇经验的 `id` 要不同，`authorId` 要对应上述作者的 `id`。流程和题目使用 `\n` 换行，页面会自动排成时间轴和题目卡片。暖心提示可以留空。

~~~json
{
  "id": "zju-2026-example",
  "authorId": "example-author",
  "major": "jizi",
  "university": "zju",
  "batch": "夏令营",
  "year": 2026,
  "date": "2026-07-15",
  "process": "上午报到并核对材料\n下午分组面试",
  "interview": "如何选择夹具的定位基准？\n介绍你负责的一项结构改进。",
  "transport": "",
  "hotel": "",
  "entrance": "",
  "other_tip": "提前整理两张能讲清项目分工的图。",
  "attachments": [
    {
      "type": "file",
      "name": "面试准备清单",
      "path": "/files/zju-interview-guide.pdf"
    },
    {
      "type": "image",
      "name": "浙江大学紫金港校区校门",
      "path": "/images/universities/banners/zju.jpg"
    }
  ]
}
~~~

本地资料先上传到 `public/files/`，再把网址写成 `/files/文件名`。配图用 `"type": "image"`，其他本地资料用 `"type": "file"`。下面是网盘附件对象，可追加到 `attachments` 数组。请换成实际的分享链接与提取码。没有资料时填 `"attachments": []`。

~~~json
{
  "type": "cloud",
  "name": "可公开的复试资料",
  "url": "https://example.com/替换为你的分享链接",
  "code": "abcd"
}
~~~

## 3. 添加一条入面未参营

把对象加到 `shortlists.json`。入面学院和备注选填。

~~~json
{
  "id": "sjtu-2026-example",
  "authorId": "example-author",
  "major": "jizi",
  "university": "sjtu",
  "batch": "夏令营",
  "year": 2026,
  "college": "机械与动力工程学院",
  "note": "确认入面后与另一场考核冲突，未参加。"
}
~~~

专业通道可填 `jizi`（机自含农机）、`chengxing`（成型）或 `gongshe`（工设）。批次可填冬令营、夏令营、预推免、九推或十推。高校 ID 是经验页地址最后一节，例如 `/majors/jizi/sjtu/` 对应 `sjtu`。也可使用站内投稿生成器搜索，再直接复制它生成的 ID。

## 站点设置

`site.json` 中的 `questionnaireUrl` 填可访问的腾讯问卷或飞书表单完整网址，`contactEmail` 填可公开的邮箱，`repositoryUrl` 填 GitHub 仓库主页。未配置的渠道可留成 `""`。需要隐藏主页充电入口时，将 `donateEnabled` 改为 `false`。

构建失败时可在 Actions 日志中搜索 `content/`，按提示检查重复 ID、不存在的作者、高校或文件。修改并提交后会重新部署。
