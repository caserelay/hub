---
layout: home
title: CaseRelay Hub
titleTemplate: false
description: 按需求和业务功能查阅 Markdown 用例、业务规则和各环境的测试报告。
hero:
  name: CaseRelay Hub
  text: 用例与报告中心
  tagline: 从需求找到用例，从用例查看业务规则、<br>验收证据和历次回归结果。
  image:
    src: /caserelay.svg
    alt: CaseRelay Hub
  actions:
    - theme: brand
      text: 什么是 CaseRelay Hub？
      link: /guide/project-overview
    - theme: alt
      text: 快速上手
      link: /guide/quick-start
    - theme: alt
      text: GitHub
      link: https://github.com/caserelay/hub
features:
  - title: 用例查询
    icon: '<svg viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="18" rx="3"/><rect x="8" y="2" width="8" height="4" rx="1.5" fill="var(--vp-c-bg-soft)"/><path d="m8 13 3 3 5-6"/></svg>'
    details: 按测试阶段、平台、分类和标签筛选用例，追溯关联的 Jira 需求。
    link: /cases/
    linkText: 全部用例
  - title: 需求验收
    icon: '<svg viewBox="0 0 24 24"><path d="M10 3Q11 11 19 12Q11 13 10 21Q9 13 1 12Q9 11 10 3ZM19 2v6m-3-3h6m-2 11v4m-2-2h4"/></svg>'
    details: 在 Agent 中安装 CaseRelay Skills，根据需求编写用例，逐步核对页面并保留证据。
    link: /skills/install
    linkText: 安装 Skills
  - title: 稳定回归
    icon: '<svg viewBox="0 0 24 24"><path d="M21 10a9 9 0 0 0-16-4L3 8m0-5v5h5M3 14a9 9 0 0 0 16 4l2-2m0 5v-5h-5"/><path d="m10 9 5 3-5 3z"/></svg>'
    details: 在独立的 Regression 仓库执行 Playwright，回到这里查看结果和失败断言。
    link: /reports/regression/
    linkText: 回归报告
  - title: 报告追溯
    icon: '<svg viewBox="0 0 24 24"><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9zM14 3v6h6M8 17v-3m4 3v-6m4 6v-4"/></svg>'
    details: 从批次汇总定位单条用例，查看执行步骤、截图和失败断言。
    link: /reports/
    linkText: 查看报告
---
