/**
 * 姓名：郑雯迪 | 学号：24001010525 |
 * 时间：2026-11-26 | 大模型：DeepSeek-V4.1-Flash
 *
 * 说明：后台接口页面说明文档的共享数据。
 * 首页文档区与 13 个 doc_*.html 页面均从此处读取标题、截图、接口与功能说明。
 */
(function () {
  'use strict';

  window.ZHENG_DOC_PAGES = [
    {
      slug: 'database',
      no: '01',
      file: 'doc_database.html',
      page: 'database.html',
      title: '数据库连接',
      summary: '输入 MySQL 用户名与密码，实时检测后端与数据库的连接状态。',
      screenshot: 'images/docs/database.jpg',
      tags: ['Node.js API', 'MySQL', '连接检测'],
      apis: [
        { method: 'POST', path: '/api/zheng_db_connect', desc: '提交账号密码并返回数据库连接结果' }
      ],
      features: [
        '账号密码表单与前端必填校验',
        '一键测试后端与 MySQL 的连接状态',
        '连接成功 / 失败信息实时提示'
      ],
      highlights: [
        '数据库凭据仅用于本次连接测试',
        '统一 JSON 响应结构',
        '异常状态提供可读提示'
      ]
    },
    {
      slug: 'news',
      no: '02',
      file: 'doc_news.html',
      page: 'news.html',
      title: '科技新闻',
      summary: '读取数据库中的科技新闻数据，展示后端接口地址与新闻列表。',
      screenshot: 'images/docs/news.jpg',
      tags: ['Node.js API', 'MySQL', '列表渲染'],
      apis: [
        { method: 'GET', path: '/api/zheng_news', desc: '按分类、关键字与分页读取新闻列表' }
      ],
      features: [
        '新闻列表与分类信息展示',
        '关键字搜索与分页浏览',
        '页面顶部展示真实接口地址与数据总数'
      ],
      highlights: [
        '接口数据实时渲染',
        '日期、来源、浏览量等元信息',
        '空状态与错误提示'
      ]
    },
    {
      slug: 'gallery',
      no: '03',
      file: 'doc_gallery.html',
      page: 'gallery.html',
      title: '茶事图文',
      summary: '六大茶类、茶器与茶史的图文卡片，数据来自数据库图文表。',
      screenshot: 'images/docs/gallery.jpg',
      tags: ['Node.js API', 'MySQL', '卡片布局'],
      apis: [
        { method: 'GET', path: '/api/zheng_gallery', desc: '读取茶文化图文卡片，支持分类筛选' }
      ],
      features: [
        '茶文化图文卡片网格',
        '按分类切换不同内容',
        '图片懒加载与悬停过渡效果'
      ],
      highlights: [
        '数据库图文数据驱动',
        '响应式卡片布局',
        '加载失败占位处理'
      ]
    },
    {
      slug: 'chat',
      no: '04',
      file: 'doc_chat.html',
      page: 'chat.html',
      title: 'AI 聊天（后端版）',
      summary: '基于硅基流动大模型 API 的智能对话页面，支持多轮上下文对话。',
      screenshot: 'images/docs/chat.jpg',
      tags: ['Node.js API', 'LLM', '多轮对话'],
      apis: [
        { method: 'POST', path: '/api/zheng_chat', desc: '发送用户消息，由后端转发大模型并返回回复' }
      ],
      features: [
        '多轮对话与上下文保持',
        '回车发送与消息气泡展示',
        '请求中状态与错误反馈'
      ],
      highlights: [
        '模型密钥保存在后端环境变量',
        '统一 JSON 响应格式',
        '消息区自动滚动到底部'
      ]
    },
    {
      slug: 'knowledge',
      no: '05',
      file: 'doc_knowledge.html',
      page: 'knowledge.html',
      title: '知识库管理',
      summary: '上传 DOC / DOCX / PPT / PPTX / PDF / TXT，自动解析并切分为文本块入库。',
      screenshot: 'images/docs/knowledge.jpg',
      tags: ['Node.js API', '文档解析', 'RAG'],
      apis: [
        { method: 'GET', path: '/api/zheng_kb_documents', desc: '读取知识库文档列表' },
        { method: 'POST', path: '/api/zheng_kb_upload', desc: '上传文档并解析切块入库' },
        { method: 'GET', path: '/api/zheng_kb_documents/:id/chunks', desc: '查看指定文档的文本切块' },
        { method: 'DELETE', path: '/api/zheng_kb_documents/:id', desc: '删除文档及其切块' }
      ],
      features: [
        '多格式文档上传与后端解析',
        '文档列表、切块数量与详情查看',
        '删除文档并即时刷新列表'
      ],
      highlights: [
        '上传格式与大小校验',
        '文本切块便于后续检索',
        '操作结果即时反馈'
      ]
    },
    {
      slug: 'knowledge_chat',
      no: '06',
      file: 'doc_knowledge_chat.html',
      page: 'knowledge_chat.html',
      title: '知识库问答',
      summary: '基于 RAG 检索的知识库自动客服，回答附带引用来源，支持选择检索范围。',
      screenshot: 'images/docs/knowledge_chat.jpg',
      tags: ['Node.js API', 'RAG', '引用来源'],
      apis: [
        { method: 'GET', path: '/api/zheng_kb_documents', desc: '读取可选的文档检索范围' },
        { method: 'POST', path: '/api/zheng_kb_ask', desc: '提交问题，返回检索增强后的答案与引用' }
      ],
      features: [
        '选择知识库范围后提问',
        '回答与引用来源同步展示',
        '无相关资料时明确提示'
      ],
      highlights: [
        '向量检索 + 大模型生成',
        '引用来源可定位原文',
        '检索范围可切换'
      ]
    },
    {
      slug: 'sentiment',
      no: '07',
      file: 'doc_sentiment.html',
      page: 'sentiment.html',
      title: '商业评论情感分析',
      summary: '上传 Excel 评论文件，大模型逐条分类为好评 / 中评 / 差评，饼状图展示分布并呈现精选评论。',
      screenshot: 'images/docs/sentiment.jpg',
      tags: ['Node.js API', 'LLM', '数据可视化'],
      apis: [
        { method: 'POST', path: '/api/zheng_sentiment_analyze', desc: '上传评论文件并返回逐条情感分类结果' }
      ],
      features: [
        'Excel 评论文件上传',
        '大模型逐条情感分类',
        '饼图统计分布与精选评论展示'
      ],
      highlights: [
        '批量评论自动分析',
        '分析结果可视化',
        '空数据与解析失败提示'
      ]
    },
    {
      slug: 'vision',
      no: '08',
      file: 'doc_vision.html',
      page: 'vision.html',
      title: 'AI 图像识别',
      summary: '上传茶叶、茶器等图片，多模态大模型识别画面主体、细节与茶文化元素，支持自定义提示词。',
      screenshot: 'images/docs/vision.jpg',
      tags: ['Node.js API', '多模态', '图像识别'],
      apis: [
        { method: 'POST', path: '/api/zheng_vision_recognize', desc: '上传图片与提示词，返回多模态识别结果' }
      ],
      features: [
        '图片上传与本地预览',
        '自定义识别提示词',
        '识别结果结构化展示'
      ],
      highlights: [
        '多模态大模型调用',
        '图片格式与大小校验',
        '请求状态与错误提示'
      ]
    },
    {
      slug: 'audio',
      no: '09',
      file: 'doc_audio.html',
      page: 'audio.html',
      title: 'AI 语音识别',
      summary: '上传音频文件，调用 SenseVoiceSmall 语音转写模型，将茶艺讲解、会议录音转为文字。',
      screenshot: 'images/docs/audio.jpg',
      tags: ['Node.js API', 'ASR', 'SenseVoice'],
      apis: [
        { method: 'POST', path: '/api/zheng_audio_transcribe', desc: '上传音频并返回语音转写文本' }
      ],
      features: [
        '音频上传与格式校验',
        '语音转写为可读文字',
        '转写结果一键复制'
      ],
      highlights: [
        '后端代理转写模型',
        '文件大小与格式限制',
        '失败场景可重试'
      ]
    },
    {
      slug: 'login',
      no: '10',
      file: 'doc_login.html',
      page: 'login.html',
      title: '用户登录',
      summary: '用户名密码登录，图形验证码保护，token 保持登录状态，支持密码加密存储。',
      screenshot: 'images/docs/login.jpg',
      tags: ['Node.js API', 'JWT', '验证码'],
      apis: [
        { method: 'GET', path: '/api/zheng_captcha', desc: '获取图形验证码' },
        { method: 'POST', path: '/api/zheng_login', desc: '校验账号、密码与验证码并返回 token' }
      ],
      features: [
        '用户名密码 + 图形验证码登录',
        '登录 token 本地保存',
        '字段级错误提示与加载状态'
      ],
      highlights: [
        '密码加密存储',
        '验证码防止机器人登录',
        '登录成功后的页面跳转'
      ]
    },
    {
      slug: 'register',
      no: '11',
      file: 'doc_register.html',
      page: 'register.html',
      title: '用户注册',
      summary: '创建新账号，表单实时校验，图形验证码防机器人，密码 PBKDF2 加盐加密。',
      screenshot: 'images/docs/register.jpg',
      tags: ['Node.js API', '表单校验', 'PBKDF2'],
      apis: [
        { method: 'GET', path: '/api/zheng_captcha', desc: '获取图形验证码' },
        { method: 'POST', path: '/api/zheng_register', desc: '提交注册信息并创建账号' }
      ],
      features: [
        '用户名、密码、确认密码实时校验',
        '图形验证码校验',
        '注册成功引导前往登录'
      ],
      highlights: [
        '密码强度与一致性检查',
        '重复用户名提示',
        'PBKDF2 加盐加密入库'
      ]
    },
    {
      slug: 'admin_login',
      no: '12',
      file: 'doc_admin_login.html',
      page: 'admin_login.html',
      title: '后台管理登录',
      summary: '管理员账号密码登录，左右分栏品牌页与登录表单，自封装 toast 提示，未登录访问管理接口将被拦截。',
      screenshot: 'images/docs/admin_login.jpg',
      tags: ['Node.js API', 'Admin', 'JWT'],
      apis: [
        { method: 'POST', path: '/api/zheng_admin_login', desc: '管理员登录并返回管理 token' },
        { method: 'GET', path: '/api/zheng_admin_info', desc: '校验登录态并返回管理员信息' }
      ],
      features: [
        '左右分栏品牌页与登录表单',
        '密码显隐与字段级错误提示',
        '登录态校验与失效自动跳转'
      ],
      highlights: [
        '自封装 toast 与确认框',
        '管理 token 鉴权',
        '未登录管理接口返回 401'
      ]
    },
    {
      slug: 'admin',
      no: '13',
      file: 'doc_admin.html',
      page: 'admin.html',
      title: '后台管理控制台',
      summary: '数据仪表盘图表由接口真实数据驱动，新闻 / 图文 / 用户三类实体支持搜索、分页、详情与增删改。',
      screenshot: 'images/docs/admin.jpg',
      tags: ['Node.js API', '数据仪表盘', 'CRUD'],
      apis: [
        { method: 'GET', path: '/api/zheng_admin_stats', desc: '读取仪表盘统计数据' },
        { method: 'GET', path: '/api/zheng_admin_options', desc: '读取筛选与表单选项' },
        { method: 'GET', path: '/api/zheng_admin_<entity>', desc: '分页查询新闻 / 图文 / 用户列表' },
        { method: 'POST', path: '/api/zheng_admin_<entity>', desc: '新增对应实体数据' },
        { method: 'PUT', path: '/api/zheng_admin_<entity>/:id', desc: '更新对应实体数据' },
        { method: 'DELETE', path: '/api/zheng_admin_<entity>/:id', desc: '删除对应实体数据' }
      ],
      features: [
        '4 张统计卡与 3 个原生 Canvas 图表',
        '新闻、图文、用户三类实体管理',
        '搜索、筛选、分页、详情与增删改'
      ],
      highlights: [
        '仪表盘数据来自真实接口',
        '自封装确认框与提示',
        '响应式后台布局'
      ]
    }
  ];
})();
