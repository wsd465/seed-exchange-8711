# 园艺交换社　/　社区论坛 · 中等

并排比较街坊的交换帖，再回到讨论里写下你的回复。

## 从干净目录运行

在本说明所在目录打开终端。使用 Python 3 启动静态服务，无需编译或下载前端依赖。

```sh
python -m http.server 8080 --bind 127.0.0.1
```

用 Chrome 打开 http://127.0.0.1:8080/reference/ 。页面只请求随包资源，加载及操作时均可断开外网。请保留目录结构，让浏览器经 HTTP 读取输入数据。

切到香草选 P01，切到花种选 P02，开启只看差异，再回全部选 P03 和 P04。移除中项，展开 P03 的跟帖，回复叶子后保存并刷新。

**核对结果**　最多三项，第四项加入被拒绝。移除 P02 后依次为 P01、P03。两项相同的回复数和时段消失。

## 分发与复查

|位置|用途|
|---|---|
|[brief/request.md](brief/request.md)|原始委托与试用后的变更|
|[inputs/](inputs/)|主输入 topics.json、两档 SVG 线框、基准和变更操作。还提供可编辑的流程图 flow.svg。|
|[reference/index.html](reference/index.html)|参考实现入口，样式和逻辑均在同一目录|
|[rubric/checks.csv](rubric/checks.csv)|22 条是非判据。每项都要通过，任一失败须复测|
|[tests/index.html](tests/index.html)|实页复盘，显示动作、变化字段、判据、实得与差值|
|[evidence/events.json](evidence/events.json)|两轮比较结果和故障定位记录，截图保存在同目录|
|[comparison.md](comparison.md)|业务输入摘要与同类任务差异|
|[SOURCES.md](SOURCES.md) 和 [sources.csv](sources.csv)|授权与逐文件来源|

向答题者单独发放委托和输入目录。评测方保留其余内容。先打开 /tests/index.html，依次选择两种操作表。也可导入 inputs/baseline.json 或 inputs/variation.json。每轮从复位开始，点事件编号即可定位。tests/expected.json 是按输入独立列出的手算判据，tests/fault.json 故意改动 B02。切回基准操作并开启错误判据，检查首个偏差是否出现在 B02。

## 自动复验

关闭手动启动的服务。在已经安装 Chrome、Node.js 和 Python 的环境中安装可选的测试依赖。页面本身不依赖该包。

```sh
npm install --no-save --package-lock=false playwright@1.62.1
node tests/verify.cjs
```

脚本会临时启动静态服务器并拦截外部请求。端口可由 PORT 环境变量指定。默认将复测截图和事件写入系统临时目录，也可把 PROOF_DIR 指向已创建的空目录。桌面视口 1440×900，手机视口 390×844，截图覆盖页面全高。

以下为 Windows 本地执行记录，端口由并行测试进程分配。

```text
$ node tests/verify.cjs
OS win32 10.0.19045 Node v24.24.0 Playwright 1.62.1 Chrome 159.0.8154.113 Python 3.12.16
1440 slots=3 fourth=blocked retained=P01,P03 nestedDraft=restored
390 slots=3 fourth=blocked retained=P01,P03 nestedDraft=restored
baseline steps=8 runs=2 stable=true checks=9
variation steps=8 runs=2 stable=true checks=8
modified input B02 detected
negative control B02 ids detected
external requests=0 console errors=0 PASS
```

![桌面操作态](evidence/active-1440.png)
