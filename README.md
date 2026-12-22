<div align="center">
	<img src="./src/assets/logo.png" width="150" height="150">
	<p align="center">
		<a href="https://v3.vuejs.org/" target="_blank">
			<img src="https://img.shields.io/badge/vue.js-vue3.x-green" alt="vue">
		</a>
		<a href="https://element-plus.gitee.io/#/zh-CN/component/changelog" target="_blank">
			<img src="https://img.shields.io/badge/element--plus-%3E2.0.0-blue" alt="element plus">
		</a>
		<a href="https://www.tslang.cn/" target="_blank">
	    <img src="https://img.shields.io/badge/typescript-%3E5.0.0-blue" alt="typescript">
	  </a>
		<a href="https://vitejs.dev/" target="_blank">
		  <img src="https://img.shields.io/badge/vite-%3E4.0.0-yellow" alt="vite">
		</a>
		<a href="https://github.com/zhany/ops-go" target="_blank">
		  <img src="https://img.shields.io/badge/license-MIT-success" alt="license">
		</a>
	</p>
	<p>&nbsp;</p>
</div>

## 🌈 项目介绍

Ops-Go UI 是 Ops-Go 运维管理系统的前端项目，基于 Vue 3 + TypeScript + Vite + Element Plus 技术栈构建。提供现代化的用户界面，覆盖主机管理、Web Terminal 与 SFTP、会话审计（含录像命令级检索）、批量任务、监控告警与多条件组合告警、日志中心、CMDB 资产管理与自动发现、数据库运维（实例 / SQL 查询 / 备份 / 监控）、配置管理（模板渲染 / 版本对比 / 配置下发 / Ansible Playbook）与工单审批流程以及细粒度权限管理等功能。后端路由由菜单接口动态下发，按钮级权限通过 `v-auth` 指令控制。

### 核心特性

- 🖥️ **Web Terminal** - 基于 xterm.js 的浏览器 SSH 终端，支持完整的终端交互与尺寸实时同步
- 📹 **会话录像回放** - 使用 asciinema-player 进行会话录像的在线回放与下载，支持录像命令级检索
- 📁 **SFTP 文件管理** - 浏览器内远程文件浏览、上传、下载、删除、重命名、新建目录
- 🚀 **任务中心** - 支持快速命令/脚本/文件分发、任务模板、可视化任务编排与批量执行
- 🛡️ **高危指令拦截** - 实时危险命令拦截提示（Web Terminal 与 SSH 堡垒机双通道）
- ⚙️ **配置管理** - 模板与变量集管理、渲染预览、版本 diff、配置项绑定、下发预览/确认/执行/回滚、Ansible Playbook 执行与详情
- 📋 **工单审批** - 工单类型/流程配置、我的工单/待办/全部工单、审批弹框、详情时间线、SLA 与统计报表
- 🗄️ **数据库运维** - 实例管理、Codemirror SQL 查询台、备份策略与恢复预览、ECharts 监控趋势
- 🔍 **资产自动发现** - SSH / 网段扫描 / SNMP 三种来源，后台任务轮询 + 结果预览导入
- 🧩 **组合告警** - 多规则 AND/OR 聚合告警规则配置与试算
- 🎨 **现代化 UI** - 基于 Element Plus 2.x 的美观界面设计，4 种布局模式
- 🔐 **权限控制** - 精细的按钮级权限控制（`v-auth` / `v-auths` / `v-auth-all`）
- 📱 **响应式设计** - 适配桌面、平板等多种设备
- ⚡ **高性能** - Vite 构建，支持热更新、代码分割、Gzip 压缩
- 🌍 **国际化** - 内置 i18n 多语言支持

---

## 🚧 环境要求

| Node.js | npm/pnpm | 浏览器 |
|---------|----------|--------|
| ≥ 16.0.0 | ≥ 7.0.0 | Chrome ≥ 87 / Edge ≥ 88 / Firefox ≥ 78 / Safari ≥ 13 |

> **注意**：本项目使用 **Vite 默认端口 `1080`** 作为开发服务器端口（非 3000），代理配置自动转发 `/api` 到后端 `localhost:8080`。

---

## ⚡ 快速开始

### 1. 克隆项目

```bash
git clone https://github.com/mona1isa/ops-go-ui.git
cd ops-go-ui
或者
git clone https://gitee.com/Zhany_v/ops-go-ui.git
cd ops-go-ui
```

### 2. 安装依赖

```bash
# 使用 npm
npm install

# 或使用 cnpm
cnpm install

# 或使用 pnpm（推荐）
pnpm install
```

### 3. 配置环境变量

项目包含三个环境配置文件：

- `.env.development` - 开发环境
- `.env.production` - 生产环境
- `.env` - 默认配置

开发环境配置示例（`.env.development`）：

```env
# 环境标识
ENV = development

# 本地环境接口地址
VITE_API_URL = http://localhost:8080

# 端口
VITE_PORT = 3000

# 是否自动打开浏览器
VITE_OPEN = true

# 是否开启 CDN
VITE_OPEN_CDN = false

# 打包路径
VITE_PUBLIC_PATH = /
```

### 4. 启动开发服务器

```bash
npm run dev
```

启动成功后，浏览器会自动打开 `http://localhost:1080`

### 5. 构建生产版本

```bash
npm run build
```

构建产物将输出到 `dist` 目录（不会自动发布）。

发布到 Web 根目录（默认 `/var/www/ops/web`，可用 `WEB_ROOT` 覆盖）：

```bash
npm run deploy:web
# 或指定构建 mode
bash scripts/deploy-web.sh --mode development
WEB_ROOT=/data/ops/web bash scripts/deploy-web.sh
```

### 6. 运行冒烟测试

```bash
npm test
```

使用 vitest + @vue/test-utils + jsdom，用例位于 `tests/`，覆盖登录、主机列表、监控告警规则、工单页面挂载与 SSH 终端主链路（5 spec / 14 用例）；接口通过 mock `@/utils/request` 拦截，不依赖后端。

---

## 📚 项目结构

```
ops-go-ui/
├── public/                    # 静态资源
├── src/                       # 源代码目录
│   ├── api/                   # API 接口定义
│   │   ├── cmdb/             # CMDB 资产/标签/关系/网段接口
│   │   ├── config/           # 配置管理接口（模板/变量集/配置项/下发/Ansible）
│   │   ├── database/         # 数据库运维接口
│   │   ├── dept/             # 部门管理接口
│   │   ├── group/            # 分组管理接口
│   │   ├── instance/         # 主机管理接口
│   │   ├── keys/             # 凭证管理接口
│   │   ├── log/              # 日志管理接口
│   │   ├── login/            # 登录接口
│   │   ├── menu/             # 菜单管理接口
│   │   ├── monitor/          # 监控采集/告警/通知接口
│   │   ├── myinstance/       # 我的主机接口
│   │   ├── role/             # 角色管理接口
│   │   ├── script/           # 脚本库接口
│   │   ├── sftp/             # SFTP 文件管理接口
│   │   ├── taskExecution/    # 任务执行接口
│   │   ├── taskPipeline/     # 任务编排接口
│   │   ├── taskTemplate/     # 任务模板接口
│   │   ├── terminal/         # 终端相关接口
│   │   ├── terminal/record.ts # 录像回放与命令检索接口
│   │   ├── ticket/           # 工单接口
│   │   └── user/             # 用户管理接口
│   ├── assets/               # 资源文件
│   ├── components/           # 公共组件
│   │   ├── auth/             # 权限组件
│   │   ├── cropper/          # 图片裁剪
│   │   ├── editor/           # 富文本编辑器
│   │   ├── iconSelector/     # 图标选择器
│   │   ├── noticeBar/        # 通知栏
│   │   ├── svgIcon/          # SVG 图标
│   │   ├── table/            # 表格组件
│   │   └── watermark/        # 水印组件
│   ├── directive/            # 自定义指令
│   ├── i18n/                 # 国际化
│   ├── layout/               # 布局组件
│   │   ├── footer/           # 页脚
│   │   ├── lockScreen/       # 锁屏
│   │   ├── logo/             # Logo
│   │   ├── main/             # 主体布局
│   │   ├── navBars/          # 顶部导航
│   │   ├── navMenu/          # 侧边菜单
│   │   └── routerView/       # 路由视图
│   ├── router/               # 路由配置
│   ├── stores/               # Pinia 状态管理
│   ├── theme/                # 主题样式
│   ├── types/                # TypeScript 类型定义
│   ├── utils/                # 工具函数
│   ├── views/                # 页面组件
│   │   ├── auth/             # 授权管理页面
│   │   ├── cmdb/             # CMDB 资产台账/拓扑/标签/IPAM/自动发现页面
│   │   ├── config/           # 配置管理页面（模板/变量集/配置项/下发/Ansible）
│   │   ├── database/         # 数据库运维页面（实例/SQL/备份/监控）
│   │   ├── dangerousCommand/ # 高危指令管理页面
│   │   ├── group/            # 主机分组页面
│   │   ├── instance/         # 主机管理页面（含终端、SFTP、绑定凭证、批量操作）
│   │   ├── keys/             # 凭证管理页面
│   │   ├── log/              # 日志中心页面（检索/采集源/日志告警/登录日志/操作审计）
│   │   ├── monitor/          # 监控告警页面（面板/采集目标/规则/事件/渠道）
│   │   ├── myinstance/       # 我的主机页面
│   │   ├── script/           # 脚本库页面
│   │   ├── system/           # 系统管理页面（用户/角色/菜单/部门/日志）
│   │   ├── taskExecution/    # 任务执行记录页面
│   │   ├── taskPipeline/     # 任务编排页面
│   │   ├── taskTemplate/     # 任务模板页面
│   │   ├── terminal/         # Web Terminal 全屏终端与录像回放（含命令检索）
│   │   ├── ticket/           # 工单页面（我的/待办/全部/类型/流程/统计）
│   │   └── ...               # 其他演示与工具页面
│   ├── App.vue               # 根组件
│   └── main.ts               # 入口文件
├── .env                      # 环境变量
├── .env.development          # 开发环境配置
├── .env.production           # 生产环境配置
├── .eslintrc.js              # ESLint 配置
├── .prettierrc.js            # Prettier 配置
├── index.html                # HTML 模板
├── package.json              # 项目依赖
├── tsconfig.json             # TypeScript 配置
├── vite.config.ts            # Vite 配置
└── README.md                 # 项目文档
```

---

## 🛠️ 技术栈

### 核心框架

| 技术 | 版本 | 说明 |
|------|------|------|
| Vue | 3.2+ | 渐进式 JavaScript 框架 |
| TypeScript | 5.0+ | JavaScript 超集 |
| Vite | 4.x | 下一代前端构建工具 |
| Vue Router | 4.x | 官方路由管理器 |
| Pinia | 2.x | Vue 官方状态管理 |

### UI 组件

| 技术 | 版本 | 说明 |
|------|------|------|
| Element Plus | 2.3+ | Vue 3 组件库 |
| @element-plus/icons-vue | 2.1+ | Element Plus 图标库 |

### 终端与录像

| 技术 | 版本 | 说明 |
|------|------|------|
| xterm | 5.3+ | Web 终端模拟器 |
| xterm-addon-fit | 0.8+ | 终端自适应插件 |
| xterm-addon-web-links | 0.9+ | 终端链接插件 |

### 工具库

| 技术 | 说明 |
|------|------|
| Axios | HTTP 客户端 |
| Echarts | 图表库 |
| echarts-gl | 3D 图表 |
| js-cookie | Cookie 操作 |
| jsencrypt | RSA 加密 |
| nprogress | 进度条 |
| screenfull | 全屏切换 |
| mitt | 事件总线 |
| qrcodejs2-fixes | 二维码生成 |
| sortablejs | 拖拽排序 |
| vue-clipboard3 | 剪贴板操作 |

### 开发工具

| 技术 | 说明 |
|------|------|
| ESLint | 代码检查 |
| Prettier | 代码格式化 |
| Sass | CSS 预处理器 |
| vite-plugin-compression | Gzip 压缩 |
| vite-plugin-vue-setup-extend-plus | 支持 setup name |

---

## 📖 主要功能模块

### 1. 用户管理
- 用户列表查询
- 用户增删改查
- 用户角色分配
- 用户状态管理

### 2. 角色管理
- 角色列表查询
- 角色增删改查
- 角色权限配置
- 菜单权限分配

### 3. 主机管理
- 主机列表查询
- 主机信息编辑
- 主机状态管理
- 主机凭证绑定

### 4. 凭证管理
- 凭证列表查询
- 凭证增删改查
- 支持密码和密钥
- 凭证加密存储

### 5. Web Terminal
- 浏览器 SSH 连接
- 终端自适应大小（FitAddon 自动适配容器尺寸）
- 终端尺寸实时同步（连接时通过 WebSocket URL 参数传递初始尺寸，连接后通过 resize 消息实时同步窗口调整）
- 多终端标签页
- 复制粘贴支持
- 会话自动录制
- 🛡️ 高危指令实时拦截提示

### 6. SFTP 文件管理
- 远程目录树形浏览
- 文件上传（拖拽/选择）
- 文件下载
- 文件/目录删除、重命名
- 新建目录
- 严格的凭证权限校验

### 7. 脚本库
- 脚本列表管理与分页查询
- 脚本增删改查
- 支持 Shell、Python 等类型
- 在线代码编辑（CodeMirror）

### 8. 任务模板
- 模板增删改查
- 三种任务类型：执行命令、执行脚本、文件分发
- 配置超时时间、执行凭证、目标路径

### 9. 任务编排
- 可视化多步骤流水线配置
- 步骤顺序与依赖关系
- 失败重试策略配置

### 10. 任务执行
- 五种执行方式：快速命令、快速脚本、快速文件、模板执行、编排执行
- 批量选择目标主机
- 实时执行状态与进度展示
- 单台主机执行结果详情（标准输出/错误输出）
- 执行记录查询与筛选
- 支持取消正在执行的任务

### 11. 会话审计
- 会话列表查询
- 会话详情查看
- 录像在线回放（asciinema-player）
- 录像文件下载

### 12. 操作日志
- 操作日志查询
- 日志详情查看
- 时间范围筛选

### 13. 高危指令管理
- 拦截规则列表
- 规则启停控制
- 内置 14 条防护规则与自定义规则
- 三种匹配模式：精确、前缀、正则

### 14. 我的主机
- 普通用户视角的主机列表
- 仅展示已授权的主机与凭证
- 一键连接 Web Terminal

### 15. 个人中心
- 个人信息查看与修改
- 密码修改

### 16. 数据库运维
- **数据库实例**：MySQL / PostgreSQL / Redis 增删改查、连通性测试、启停；切换类型自动带入默认端口
- **SQL 查询**：Codemirror SQL 编辑器（SQL 语法高亮）、实例下拉、只读/允许写切换、结果表格、执行历史
- **备份恢复**：备份策略（间隔/保留天数/启停）、立即备份、备份记录下载与删除、恢复内容预览（不执行）
- **数据库监控**：连接数 / QPS / 慢查询 / 主从延迟的趋势图（ECharts）与当前值面板

### 17. 资产自动发现
- 三种来源：SSH 主机指纹、网段 ICMP/端口扫描、SNMP v2c 设备探测
- 创建任务后后台执行，列表轮询状态；SNMP community 掩码显示
- 发现结果仅预览，勾选后「导入选中」写入 CMDB 资产台账

### 18. 组合告警规则
- 引用多条普通规则按 AND/OR 聚合，按主机触发告警
- 支持子规则多选、级别/持续时长/冷却/通知渠道配置与试算

### 19. 配置管理
- **配置模板**：模板 CRUD、变量定义与类型校验、受限渲染预览（变量来源/默认值）、敏感值掩码；不可变版本、发布/回滚、内容行级 diff 与变量定义 diff
- **变量集**：CRUD/启停、敏感值加密存储（回显恒为 `******`，保留语义）、下拉选项
- **配置项**：绑定模板与变量集、目标主机/分组、远程路径/权限/属主、校验与重载命令；列表区分模板「已停用/未发布」状态
- **配置下发**：预览（逐主机渲染 + 命令步骤）→ 确认 → 执行/回滚；每主机结果详情（输出、错误、阶段、耗时）与任务历史
- **Ansible Playbook**：Playbook 与版本管理、YAML 校验、执行预览（目标/命令/变量）、执行详情（输出、PLAY RECAP、截断标记）、取消与超时

### 20. 工单审批流程
- 我的工单 / 待我审批 / 全部工单 / 工单统计页签
- 工单类型与流程配置；新建/编辑工单表单、详情抽屉（时间线、评论）
- 审批弹框（通过/驳回）、开始执行/完成/关闭等动作按钮，按钮级权限控制
- SLA 超时标记与「仅看超时」筛选；状态/类型分布与趋势统计

### 21. 会话命令检索与批量操作
- 录像回放页「命令检索」：按关键字（可叠加时间范围）在所有已完成会话录像中检索用户输入命令
- 主机列表多选后「批量调整分组」「批量绑定凭证」，复用后端批量接口

---

## 🔧 开发指南

### 添加新页面

1. 在 `src/views/` 下创建页面组件
2. 在 `src/router/route.ts` 中添加路由配置
3. 在 `src/api/` 中创建对应的 API 接口
4. 在后端菜单管理中配置菜单项

### 添加 API 接口

在 `src/api/` 目录下创建接口文件：

```typescript
// src/api/example.ts
import request from '/@/utils/request';

/**
 * 获取列表
 */
export const getList = (params: any) => {
	return request({
		url: '/example/list',
		method: 'get',
		params,
	});
};

/**
 * 创建
 */
export const create = (data: any) => {
	return request({
		url: '/example/create',
		method: 'post',
		data,
	});
};
```

### 使用 Pinia Store

```typescript
import { defineStore } from 'pinia';

export const useExampleStore = defineStore('example', {
	state: () => ({
		count: 0,
	}),
	actions: {
		increment() {
			this.count++;
		},
	},
});
```

### 自定义指令

项目已包含自定义指令，使用方式：

```vue
<!-- 权限指令 -->
<el-button v-auth="'user:add'">添加用户</el-button>

<!-- 防抖指令 -->
<el-button v-debounce="handleClick">点击</el-button>

<!-- 节流指令 -->
<el-button v-throttle="handleClick">点击</el-button>
```

---

## 🎨 主题定制

### 修改主题色

在 `src/theme/element.scss` 中修改 Element Plus 主题变量：

```scss
@forward 'element-plus/theme-chalk/src/common/var.scss' with (
  $colors: (
    'primary': (
      'base': #409eff,
    ),
  ),
);
```

### 自定义主题

在 `src/theme/app.scss` 中可以自定义应用主题：

```scss
// 自定义主题色
$bg-color: #ffffff;
$text-color: #303133;
```

---

## 📦 构建优化

### CDN 加速

修改 `.env` 文件中的 `VITE_OPEN_CDN` 为 `true`，在 `vite.config.ts` 中配置 CDN 地址。

### 代码分割

Vite 已配置自动代码分割，生产构建时会自动将依赖分离到独立的 chunk 文件。

### Gzip 压缩

项目已集成 `vite-plugin-compression`，构建时会自动生成 `.gz` 压缩文件。

---

## 🔐 安全建议

1. **生产环境配置**
   - 修改 `.env.production` 中的 API 地址
   - 启用 HTTPS
   - 配置正确的 CORS 策略

2. **代码安全**
   - 不要在前端存储敏感信息
   - 使用 HTTPS 传输数据
   - 定期更新依赖包

3. **权限控制**
   - 合理配置按钮级权限
   - 后端接口必须进行权限校验

---

## ❓ 常见问题

### 1. 安装依赖失败

```bash
# 清除缓存重新安装
rm -rf node_modules package-lock.json
npm install
```

### 2. 开发服务器启动失败

检查端口 `1080` 是否被占用，修改 `.env` 中的 `VITE_PORT`。

### 3. WebSocket 连接失败

检查 Vite 代理配置，确保 `ws: true` 已开启。Vite 配置文件中 `/api` 代理已默认开启 WebSocket 支持。

### 4. 终端无法连接

- 检查后端服务是否启动在 `8080` 端口
- 确认 Vite 代理配置正确（开发环境）
- 生产环境确认 Nginx 已配置 WebSocket 转发
- 查看浏览器控制台错误信息

### 5. SFTP 文件管理加载失败

- 确认后端服务正常
- 确认用户对主机和凭证拥有授权
- 检查目标主机 SSH/SFTP 服务是否开启

### 6. 终端内容不换行 / 行宽异常

- 确认前后端均已部署最新版本（终端尺寸同步功能需要前后端同步更新）
- 强制刷新浏览器（`Ctrl+Shift+R`）确保加载最新前端资源
- 检查浏览器 DevTools → Network → WS，确认 WebSocket 连接 URL 中包含 `cols` 和 `rows` 参数
- 确认 SSH 连接成功后前端发送了 `resize` 类型消息

---

## 🤝 贡献指南

欢迎贡献代码！请遵循以下步骤：

1. Fork 本仓库
2. 创建特性分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 提交 Pull Request

### 代码规范

- 遵循 Vue 3 官方风格指南
- 使用 TypeScript 进行类型检查
- 提交前运行 `npm run lint-fix` 修复代码格式问题

---

## 📄 许可证

本项目基于 [MIT](LICENSE) 许可证开源。

---

## 🔗 相关链接

- **后端项目**: [Ops-Go](https://github.com/mona1isa/ops-go)
- **Vue 3 文档**: [https://vuejs.org/](https://vuejs.org/)
- **Element Plus 文档**: [https://element-plus.org/](https://element-plus.org/)
- **Vite 文档**: [https://vitejs.dev/](https://vitejs.dev/)
- **xterm.js 文档**: [https://xtermjs.org/](https://xtermjs.org/)

---

## 👥 作者

- **Zhany_v** - [GitHub](https://github.com/mona1isa)

---

## 💖 致谢

感谢以下开源项目：

- [Vue.js](https://github.com/vuejs/vue)
- [Element Plus](https://github.com/element-plus/element-plus)
- [Vite](https://github.com/vitejs/vite)
- [xterm.js](https://github.com/xtermjs/xterm.js)
- [Pinia](https://github.com/vuejs/pinia)
- [vue-next-admin](https://gitee.com/lyt-top/vue-next-admin) - 本项目基于该模板二次开发

---

## 📮 联系方式

- **Issues**: [GitHub Issues](https://github.com/mona1isa/ops-go-ui/issues)
- **Email**: zhangyu_neu[at]sina.com

如果觉得项目不错，欢迎 Star 支持一下！
