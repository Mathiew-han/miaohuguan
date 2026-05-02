# 宠物小程序项目说明

本仓库包含微信小程序前端与后端服务初始化工程，面向「上门喂猫/宠托师灵活用工」场景，支持角色化流程、订单流转、高德地图能力与后台运营入口。

## 目录结构

```text
宠物小程序/
├─ miniprogram/          # 微信小程序（已存在）
├─ cloudfunctions/       # 微信云开发云函数（本次新增）
│  ├─ petApi/            # 统一业务入口（action 路由）
│  ├─ dbBootstrap/       # 数据库初始化函数
│  └─ common/            # 公共种子数据
├─ cloud/
│  └─ database/          # 云数据库集合、权限规则、seed
├─ server/               # 后端服务（本次新增）
│  ├─ src/
│  │  ├─ config/         # 环境配置
│  │  ├─ lib/            # 仓储与高德地图封装
│  │  ├─ middlewares/    # 鉴权与异常处理
│  │  └─ modules/        # auth/users/sitters/orders/map/admin
│  ├─ sql/
│  │  └─ schema.sql      # PostgreSQL 初始表结构
│  ├─ .env.example
│  └─ package.json
└─ README.md
```

## 前端（小程序）现状

- 主包页面：`home/sitters/community/orders/profile/auth-login`
- 分包页面：`packages/customer`、`packages/sitter`、`packages/common`
- 现有服务层：`services/mock-data.js`、`services/session.js`、`services/order-store.js`、`services/amap.js`
- 角色链路：`customer` → `sitter_pending` → `sitter_active`

## 后端架构说明（已启动）

- 技术栈：`Node.js + Express + Zod + JWT`
- API 分层：
  - `api/*`：面向小程序业务接口
  - `admin-api/*`：面向运营后台接口（权限更严格）
- 模块边界：
  - `auth`：登录、令牌、用户态
  - `users`：用户信息、宠物、地址
  - `sitters`：宠托师列表、可接订单池
  - `orders`：下单、查单、接单状态流转
  - `map`：高德静态地图链接生成（服务端持有 Key）
  - `admin`：后台概览、审核列表示例

## 微信云开发架构（本次完成）

- 云函数目录：`cloudfunctions/`（已配置到 `project.config.json` 的 `cloudfunctionRoot`）
- `petApi` 云函数采用单入口多动作：
  - `authLogin`
  - `getUserProfile`
  - `getDefaultAvatars`
  - `bindAvatar`
  - `listUserPets`
  - `listUserAddresses`
  - `listSitters`
  - `listOrders`
  - `createOrder`
  - `acceptOrder`
  - `listPoolOrders`
  - `adminDashboard`
  - `mapStatic`
- `dbBootstrap` 云函数用于一键创建集合并灌入种子数据
- 小程序已新增 `miniprogram/services/cloud-api.js`，登录页已改为调用云函数登录
- 已新增头像云端机制：用户/宠托师头像上传到云存储，未上传时使用云端匿名默认头像

## 数据库架构（MVP）

`server/sql/schema.sql` 预置以下核心表：

- `users`：用户主表
- `sitters`：宠托师主表（状态、坐标、评分）
- `orders`：订单主表（状态码、金额、时间、地址）

后续建议扩展：

- `pets`、`addresses`、`order_proofs`、`payments`、`refunds`
- `settlements`、`payout_batches`（灵活用工结算）
- `admin_users`、`admin_roles`、`audit_logs`

## 高德地图 API 接入建议

- 小程序仅上传经纬度，后端统一调用高德 Web 服务
- 将 `AMAP_WEB_API_KEY` 存放在 `server/.env`，避免前端明文暴露
- 现有演示接口：`GET /api/map/static-map`
- 云函数模式下可调用 `petApi` 的 `mapStatic` action

## 灵活用工（宠托师）关键流程

1. 入驻申请：资料提交 -> 审核中 -> 审核通过
2. 接单流程：订单池筛选 -> 抢单/接单 -> 服务执行
3. 履约证明：图文/视频凭证上传
4. 结算打款：按订单/周期结算，进入打款批次

## 本地启动

### 1) 启动后端

```bash
cd server
cp .env.example .env
npm install
npm run dev
```

默认地址：`http://localhost:3000`

### 2) 启用微信云开发（推荐）

1. 打开微信开发者工具，确认项目已关联云开发环境。
2. 在 `miniprogram/services/cloud-config.js` 填入你的 `CLOUD_ENV_ID`。
3. 右键 `cloudfunctions/petApi` 与 `cloudfunctions/dbBootstrap` 分别执行“上传并部署：云端安装依赖”。
4. 调用一次 `dbBootstrap`（云函数测试）初始化集合和种子数据。
5. 重新编译小程序，使用登录页触发 `petApi.authLogin`。

### 3) 核心接口示例

- `GET /health`
- `POST /api/auth/login`
- `GET /api/users/me`
- `GET /api/orders/list`
- `POST /api/orders/create`
- `POST /api/orders/:orderId/accept`
- `GET /api/sitters/list`
- `GET /api/sitters/pool-orders`
- `GET /api/map/static-map`
- `GET /admin-api/dashboard`

## 下一步建议

- 将小程序 `services/*` 从 mock 切换为真实 API 调用
- 补充支付、退款、凭证上传、审核流与结算流
- 接入 PostgreSQL + Redis + 对象存储，完善后台 RBAC 与审计日志
