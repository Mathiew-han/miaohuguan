# 宠物小程序项目说明

本仓库包含微信小程序前端与后端服务初始化工程，面向「上门喂猫/宠托师灵活用工」场景，支持角色化流程、订单流转、微信内置地图与定位能力、后台运营入口。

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
│  │  ├─ lib/            # 仓储、上传与对象存储封装
│  │  ├─ middlewares/    # 鉴权与异常处理
│  │  └─ modules/        # auth/users/sitters/orders/media/admin
│  ├─ sql/
│  │  └─ schema.sql      # PostgreSQL 初始表结构
│  ├─ .env.example
│  └─ package.json
└─ README.md
```

## 前端（小程序）现状

- 主包页面：`home/sitters/community/orders/profile/auth-login`
- 分包页面：`packages/customer`、`packages/sitter`、`packages/common`
- 现有服务层：`services/mock-data.js`、`services/session.js`、`services/order-store.js`、`services/cloud-api.js`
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
  - `media`：头像上传、默认头像配置、COS 资源访问
  - `admin`：后台概览、审核列表示例

## 头像存储架构（腾讯云 COS + 外部后端）

- 小程序头像不再写入代码目录，也不依赖 `wx.cloud.uploadFile`
- 小程序通过 `wx.uploadFile` 上传到外部后端：`POST /api/media/avatar/upload`
- 后端接收图片后，转存到腾讯云 COS，并返回可直接展示的 `avatarUrl`
- 数据层只保存头像 URL，便于小程序端和外部管理后台共用
- 默认头像通过 `GET /api/media/avatar-defaults` 获取，也可以通过 `PUT /api/media/avatar-defaults` 更新
- 推荐将 `COS_PUBLIC_BASE_URL` 配置为已绑定 COS 的自定义域名或 CDN 域名

当前实现涉及：

- 小程序接口配置：`miniprogram/services/cloud-config.js`
- 小程序头像上传：`miniprogram/services/avatar-cloud.js`
- 后端头像路由：`server/src/modules/media/routes.js`
- 腾讯云 COS 封装：`server/src/lib/cos-client.js`

## 数据库架构（MVP）

`server/sql/schema.sql` 预置以下核心表：

- `users`：用户主表
- `sitters`：宠托师主表（状态、坐标、评分）
- `orders`：订单主表（状态码、金额、时间、地址）

后续建议扩展：

- `pets`、`addresses`、`order_proofs`、`payments`、`refunds`
- `settlements`、`payout_batches`（灵活用工结算）
- `admin_users`、`admin_roles`、`audit_logs`

## 微信内置地图与定位

- 宠托师详情页使用微信小程序原生 `map` 组件展示服务范围，不再依赖高德静态地图链接
- 小程序通过 `wx.getLocation({ type: "gcj02" })` 获取用户当前位置，并用 `show-location` 展示用户位置
- 通过 `wx.openLocation` 打开微信内置地图查看宠托师服务点位
- `miniprogram/app.json` 已声明 `scope.userLocation` 权限说明和 `requiredPrivateInfos: ["getLocation"]`
- 不再需要 `AMAP_WEB_API_KEY` 或后端 `/api/map/static-map` 接口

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

`.env` 需要至少补齐以下配置：

```bash
COS_SECRET_ID=你的腾讯云密钥 ID
COS_SECRET_KEY=你的腾讯云密钥 Key
COS_BUCKET=你的存储桶名
COS_REGION=ap-shanghai
COS_PUBLIC_BASE_URL=https://static.your-domain.com
```

说明：

- `COS_PUBLIC_BASE_URL` 建议使用已绑定到 COS 的自定义源站域名或 CDN 域名
- 小程序展示头像时直接使用这个域名返回的 URL
- 外部管理后台也应复用同一套 URL 读写逻辑

### 2) 配置小程序域名

在微信公众平台或开发者工具中，至少配置以下域名：

1. `request` 合法域名：你的后端 API 域名，例如 `https://api.your-domain.com`
2. `uploadFile` 合法域名：同上，如果头像上传仍走同一后端域名
3. `downloadFile` 合法域名：你的 COS 自定义域名或 CDN 域名，例如 `https://static.your-domain.com`

本地调试时，`miniprogram/services/cloud-config.js` 里可以暂时指向 `http://127.0.0.1:3000/api`；真机和正式版必须切换到 HTTPS 正式域名。

### 3) 核心接口示例

- `GET /health`
- `POST /api/auth/login`
- `GET /api/users/me`
- `GET /api/media/avatar-defaults`
- `PUT /api/media/avatar-defaults`
- `POST /api/media/avatar/upload`
- `GET /api/orders/list`
- `POST /api/orders/create`
- `POST /api/orders/:orderId/accept`
- `GET /api/sitters/list`
- `GET /api/sitters/pool-orders`
- `GET /admin-api/dashboard`

## 下一步建议

- 将小程序 `services/*` 从 mock 切换为真实 API 调用
- 补充支付、退款、凭证上传、审核流与结算流
- 接入 PostgreSQL + Redis + 对象存储，完善后台 RBAC 与审计日志
