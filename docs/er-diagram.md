# 喵护上门喂猫 P0 实体关联图

本文档描述当前真实后端体系的 P0 数据模型。产品主链路是顾客下单上门喂猫，喵护官接单，到店定位校验，上传服务凭证，顾客评价。

```mermaid
erDiagram
  USERS ||--o{ PETS : owns
  USERS ||--o{ ADDRESSES : saves
  USERS ||--o{ ORDERS : places
  USERS ||--o| SITTERS : becomes
  USERS ||--o{ SITTER_APPLICATIONS : submits
  USERS ||--o{ PAYMENTS : pays
  USERS ||--o{ REVIEWS : writes

  SITTERS ||--o{ ORDERS : accepts
  SITTERS ||--o{ SITTER_APPLICATIONS : receives
  SITTERS ||--o| SITTER_DEPOSITS : has
  SITTERS ||--o{ SERVICE_CHECKINS : checks_in
  SITTERS ||--o{ SERVICE_PROOFS : uploads
  SITTERS ||--o{ REVIEWS : receives

  SERVICE_SKUS ||--o{ ORDERS : prices
  ORDERS ||--o{ ORDER_PRICE_ITEMS : contains
  ORDERS ||--o{ ORDER_STATUS_LOGS : records
  ORDERS ||--o{ PAYMENTS : has
  ORDERS ||--o{ SERVICE_CHECKINS : has
  ORDERS ||--o{ SERVICE_PROOFS : has
  ORDERS ||--o| REVIEWS : ends_with

  USERS {
    varchar id PK
    varchar openid UK
    varchar nickname
    varchar phone
    varchar role
    text avatar_url
    text intro
  }

  PETS {
    varchar id PK
    varchar user_id FK
    varchar name
    varchar species
    varchar breed
    varchar age_text
    date birthday
    numeric weight_kg
    varchar gender
    text personality
    jsonb tags
    text photo_url
  }

  ADDRESSES {
    varchar id PK
    varchar user_id FK
    varchar title
    varchar contact_name
    varchar contact_phone
    text detail
    numeric latitude
    numeric longitude
    boolean is_default
  }

  SITTERS {
    varchar id PK
    varchar user_id FK
    varchar display_name
    varchar phone
    text avatar_url
    text bio
    varchar status
    integer service_radius_meters
    numeric longitude
    numeric latitude
    varchar location_name
    numeric rating
    integer service_count
    integer praise_count
    jsonb tags
    jsonb gallery_photos
    varchar deposit_status
    integer deposit_amount_cents
  }

  SITTER_APPLICATIONS {
    varchar id PK
    varchar user_id FK
    varchar sitter_id FK
    varchar real_name
    varchar phone
    varchar service_area
    text service_address
    numeric latitude
    numeric longitude
    text intro
    jsonb display_photos
    boolean agreement_accepted
    varchar status
  }

  SITTER_DEPOSITS {
    varchar id PK
    varchar sitter_id FK
    varchar user_id FK
    integer amount_cents
    varchar status
    timestamptz paid_at
    timestamptz refunded_at
  }

  SERVICE_SKUS {
    varchar id PK
    varchar name
    varchar service_type
    integer base_price_cents
    varchar status
  }

  ORDERS {
    varchar id PK
    varchar customer_id FK
    varchar sitter_id FK
    varchar service_sku_id FK
    varchar service_name
    varchar status_code
    varchar status_text
    timestamptz scheduled_start_at
    timestamptz scheduled_end_at
    varchar schedule_text
    jsonb address_snapshot
    jsonb pet_snapshot
    integer amount_cents
    varchar payment_status
  }

  ORDER_PRICE_ITEMS {
    varchar id PK
    varchar order_id FK
    varchar label
    integer amount_cents
    integer sort_order
  }

  ORDER_STATUS_LOGS {
    varchar id PK
    varchar order_id FK
    varchar from_status
    varchar to_status
    varchar actor_type
    varchar actor_id
  }

  PAYMENTS {
    varchar id PK
    varchar order_id FK
    varchar user_id FK
    integer amount_cents
    varchar channel
    varchar status
    varchar transaction_no
  }

  SERVICE_CHECKINS {
    varchar id PK
    varchar order_id FK
    varchar sitter_id FK
    numeric latitude
    numeric longitude
    integer distance_meters
    boolean passed
  }

  SERVICE_PROOFS {
    varchar id PK
    varchar order_id FK
    varchar sitter_id FK
    text video_url
    text diary_text
    jsonb photos
  }

  REVIEWS {
    varchar id PK
    varchar order_id FK
    varchar customer_id FK
    varchar sitter_id FK
    integer rating
    text content
  }
```

## P0 状态流

订单状态采用 `orders.status_code` 作为后端事实字段，前端展示使用 `orders.status_text`：

1. `PENDING_PAYMENT`：顾客创建上门喂猫订单，待支付。
2. `PENDING_SITTER_ACCEPT`：支付成功，进入喵护官待接单池。
3. `ACCEPTED`：喵护官接单，订单待服务。
4. `IN_SERVICE`：喵护官到达服务地址附近，定位校验通过，开始服务。
5. `COMPLETED`：喵护官上传服务视频、照片和宠托日记，订单待评价。
6. `REVIEWED`：顾客完成评价，订单闭环。

## 真实后端接口切片

- `GET /api/users/me`：读取当前登录用户资料。
- `PUT /api/users/me`：保存昵称、手机号、个人介绍和头像地址。
- `GET /api/users/me/pets`：读取当前用户猫咪档案。
- `POST /api/users/me/pets`：新增猫咪档案。
- `PUT /api/users/me/pets/:petId`：更新猫咪档案。
- `GET /api/users/me/addresses`：读取当前用户服务地址。
- `POST /api/users/me/addresses`：新增服务地址。
- `GET /api/sitters/list`：读取已通过喵护官列表。
- `GET /api/sitters/:sitterId`：读取喵护官详情、服务日记和评价。
- `POST /api/sitters/onboarding`：提交喵护官入驻资料、记录押金托管并切换为 `sitter_active`。
- `GET /api/orders/list`：按当前角色读取顾客订单或喵护官订单池。
- `POST /api/orders/create`：创建上门喂猫订单。
- `POST /api/orders/:orderId/pay/mock`：P0 模拟支付。
- `POST /api/orders/:orderId/accept`：喵护官接单。
- `POST /api/orders/:orderId/start`：定位校验并开始服务。
- `POST /api/orders/:orderId/proofs`：提交服务凭证。
- `POST /api/orders/:orderId/reviews`：顾客评价。
