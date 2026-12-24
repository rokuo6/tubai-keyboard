# 兔白日语键盘　电脑版（Windows）

**[点这里下载 tubai-pc.zip](https://github.com/rokuo6/tubai-keyboard/raw/gh-pages/download/tubai-pc.zip)**　试用中，遇到问题请告诉我。

Windows 8.1 以上，20 MB。打日语，但按键照中文输入法的习惯：一打字候选就出来，直接按数字选。

<img src="../docs/pc.webp" width="420" alt="电脑版的候选窗口示意图：打 keaii，第一个是可愛い，旁边写着读音和中文意思">

（示意图，实际样子会有一点不同。）

**安装：**

1. 把下载的压缩包**解压出来**，双击里面的 `install.bat`。
2. 出来蓝色的「Windows 已保护你的电脑」，点「更多信息」，再点「仍要运行」。
3. 问「要允许此应用更改你的设备吗」，选「是」。
4. 装好以后按 `Win`＋`空格`，换到「小狼毫」。

| 按键 | 做什么 |
|---|---|
| `空格` | 选第一个 |
| `1`～`7` | 选对应的那个 |
| `=`　`-` | 下一页，上一页 |
| `回车` | 原样打出字母 |
| `Shift` | 换成英文，再按一下换回来 |
| `-` | 还没翻页时是长音，`ra-men` 出来「ラーメン」 |

不会读的汉字一样可以打中文拼音，候选右边有读音和中文意思。常选的词会往前排。

## 桌面上的兔白（装的时候可以选）

<img src="../docs/pet.webp" width="640" alt="桌面右下角的像素兔白，身体里写着单词，上面是打开的背词窗口">

一只像素小兔子，肚子里写着日语单词。鼠标停上去看读音和意思，点一下打开工具：

- **背词**：N5 到 N1，先认、再拼读音、再选意思。平时用中文打出来的词会自动排进来
- **手写**：鼠标按住左键写；触控板按住 `Ctrl` 滑动是写，松开是抬笔
- 计算器、汇率、常用语、颜文字、查词，点一下就打进正在用的软件里

大小、跑不跑、多久换一个词、开机时出不出来，都在它的设置里改。不想要就选「不要」，输入法照常用。

更新就是下载新的压缩包，再双击一次 `install.bat`。

它靠免费开源的输入法[小狼毫](https://github.com/rime/weasel)运行，压缩包里带着它的官方安装程序。以前自己配过小狼毫的话，你的设置不会被动。

## 自己打包

```
node build.js
python3 pet/mkdata.py DotGothic16.ttf fusion-pixel-12px-proportional-sc.woff
bash pet/build.sh
python3 pack.py weasel-0.18.0.0-installer.exe tubai-pc.zip
```

小狼毫的安装程序在[它的发布页](https://github.com/rime/weasel/releases)。兔白是 `pet/` 里的 C++ 程序，用 mingw-w64 编译，样子在 `pet/sprite.txt` 里，一个字母就是一个像素。`test/` 里是按键测试和安装脚本的走查。
