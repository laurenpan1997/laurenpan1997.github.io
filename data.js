window.SITE_DATA = {
  battles: {
    b1: {
      metaZh: "01 · 训练数据供应市场与 RL 环境",
      metaEn: "01 · TRAINING DATA MARKET & RL ENVIRONMENTS",
      titleZh: "训练数据为什么价差能拉到一万倍",
      titleEn: "Why Training Data Prices Span Four Orders of Magnitude",
      bodyZh: "前阵子把训练数据市场完整梳理了一遍。公开成交价从不到一美分的合成数据，到两百至两千美元一道的强化学习任务，再到三十万美元复刻一个 Slack 级别的软件环境，中间隔了四个数量级。海外大厂一年外采大约五十五到八十亿美元，国内真正流向外部的高阶预算只有十到二十亿，和一级市场给新锐公司开出的估值差了一大截。\n\n现在大厂已经把采购权交回研究员手里，靠查日志、跑消融实验清退了不少注水和刷榜的供应商；连公开代码评测集抽查也发现，近六成难题本身就有设计缺陷。纯靠人力堆定制环境，毛利很容易被专家成本吃掉，新团队想走通，关键还是同一套环境能不能复用给多家客户。",
      bodyEn: "Public transaction prices span four orders of magnitude—from under $0.01 synthetic pairs to $200–$2,000 RL tasks and ~$300k Slack-class environments. Labs now audit logs and run ablations; startups sustain positive ROI mainly by reusing environment assets across clients.",
      resultZh: "后来做成了 12 个月立项测算表，也帮我们在数据赛道挑出真有壁垒的团队"
    },
    b2: {
      metaZh: "02 · 物理世界与生命科学数据",
      metaEn: "02 · PHYSICAL WORLD & LIFE SCIENCE DATA",
      titleZh: "机器人和生命科学里，真正稀缺的是哪三层数据",
      titleEn: "Where Scarcity Actually Lives in Robotics & Life-Science Data",
      bodyZh: "算力可以堆，但真实世界里一次化学反应、一次机械抓取消耗的时间压不缩。把机器人和生物医药、材料领域的数据拆成五层看，表层的操作视频和常规传感器记录会随着采集硬件降价和开源数据集增多越来越常见。\n\n真正难拿到的是后面三层：主动改变工艺或抓取条件得到的因果数据、因为论文只发成功结果而被埋掉的 97% 失败实验记录，以及资深研究员看仪器异常时的经验。加上医院和药企有严格的产权和保密限制，直接买卖存量文件很难成立。梳理完 1,100 多家药械生科机构后，更现实的做法是按需开高通量实验定向生产，或者数据不出实验室联合建模。",
      bodyEn: "Surface video and routine sensor streams commoditise fast. Durable scarcity sits in causal interventions, the ~97% of failed wet-lab experiments never published, and expert interpretation—pushing models toward on-demand high-throughput experiments and data-in-place collaboration.",
      resultZh: "帮团队分清科研领域里谁在买传统信息化软件，谁真正需要高通量仿真和训练算力"
    },
    b3: {
      metaZh: "03 · 企业 Agent 招标与落地",
      metaEn: "03 · ENTERPRISE AGENT TENDERS & ADOPTION",
      titleZh: "逐条看过 2,047 个智能体招标之后，发现惯用的四层分法并不成立",
      titleEn: "After Reading 2,047 Agent Tenders: Why the Usual 4-Layer Maturity Model Breaks",
      bodyZh: "过去大家习惯按“个人办公到核心生产”把企业智能体分成四层，但把 2,047 个公开招投标项目逐条核对下来，会发现按买方真实意图分更贴近现实：用于具体业务应用的占 39.6%，平台和算力这类能力建设占 23.6%，高校课程与实训室占 15.2%，剩下的公开信息还不够细。\n\n再对照 600 多个企业落地案例，能跨过尝鲜期持续用下去的公司，往往先把自己的业务规矩和合规底线写成内部评测基准（Private Benchmark），再靠同策略蒸馏（On-Policy Distillation）把线上真实记录收回来不断调模型。真正会复购的场景大多满足三条：每天高频发生、一家门店或厂区跑通后能低成本复制到上百家、有明确负责的业务部门。",
      bodyEn: "Auditing 2,047 public Agent tenders by actual buyer intent shows 39.6% fund business applications, 23.6% platforms/compute, and 15.2% teaching labs. Lasting adoption pairs Private Benchmarks with On-Policy Distillation across repeatable, multi-site workflows.",
      resultZh: "从中提炼出三项产品改进建议：长任务断点续跑、老系统低成本接入，以及把行业规则和对话分开管"
    },
    b4: {
      metaZh: "04 · 前沿模型财务与 Token 生意",
      metaEn: "04 · FRONTIER MODEL FINANCIALS & TOKEN ECONOMICS",
      titleZh: "高毛利背后藏着庞大的算力账，客户自建网关也在改变留存逻辑",
      titleEn: "Behind 85% Gross Margins Sit Massive Compute Commitments—and Gateway Switching Risk",
      bodyZh: "拆解前沿模型公司的公开招股书，能看出这门生意的真实成本结构：85% 左右的会计毛利率只算了已收费服务的交付成本，庞大的训练和研发算力都记在毛利之外，背后还压着数千亿美元的长期算力采购承诺。一旦客户调用涨得比长期机房交付还快，临时高价补买算力就会直接吞掉当季利润。\n\n放到日常的 Token 业务里，也不能只看调用总量。按谁在用、谁采购、谁买单拆开直销、聚合分销、渠道集采、园区补贴和算力工厂五本账，研发写代码和终端执行因为结果能靠编译测试直接验证，是最稳的付费场景；但只要大客户自己搭了统一转发网关，几天之内就能把流量平滑切去别家。",
      bodyEn: "Deconstructing frontier-model S-1 filings reveals that ~85% accounting gross margins exclude training compute while urgent short-term capacity buys compress profit. Coding workloads show highest stickiness, yet customer-owned gateways can switch providers in days.",
      resultZh: "推动按终端持续真实消耗分级配资源，用上下文缓存、工具链权限和年度阶梯保底留住主力客户"
    },
    b5: {
      metaZh: "05 · 具身智能硬件与订单核查",
      metaEn: "05 · ROBOTICS HARDWARE & ORDER AUDITS (135 PLATES)",
      titleZh: "为了不被概念演示绕晕，先画了 135 张机械原理图",
      titleEn: "Drawing 135 Mechanical Plates to Separate Real GPU Demand from Demo Polish",
      bodyZh: "看具身智能时如果只看发布会视频，很容易把硬件热闹错当成云算力需求。我从底层机械结构开始自己整理了 135 幅图解：比如谐波减速器靠薄壁柔轮和刚轮每转差 2 个齿实现 1 比 100 减速，难在特种钢材寿命和热处理，研发几乎不需要云端大算力；灵巧手空载比划很顺畅，真受力拧螺丝连干几小时就要面对温升、磨损和打滑；世界模型画面再像电影，算不准杯子接触桌面的微滑移，真机照样撞坏东西。\n\n同时把学会计时查关联交易的习惯带进了尽调，专门核对终端开机运行日志和分期回款，把共同投资方互采和渠道压货的水分先筛掉。",
      bodyEn: "Authored 135 visual plates connecting actuator mechanics, loaded thermal limits, and contact-physics bottlenecks directly to GPU demand—paired with forensic checks on deployment logs and instalment payments to spot reciprocal channel stuffing.",
      resultZh: "这些判断直接写进了选客系统，纯硬件制造环节自动降权，精力集中到真正在跑物理仿真和训练的团队"
    },
    b6: {
      metaZh: "06 · 高校课题组、RSI 进展与早期拓展",
      metaEn: "06 · ACADEMIC LABS, RSI LIMITS & EARLY VENTURES",
      titleZh: "不等公开招标，提前在课题组和首轮阶段找到新锐团队",
      titleEn: "Reaching Lab Teams Pre-RFP & Separating RSI Hype from Empirical Limits",
      bodyZh: "等到创业公司发公开招投标再进场，大多只剩比价了。我们建了一套日常跟踪办法，持续关注顶尖高校课题组一作、模型实验室后训练骨干流动，加上 50 多期一线创始人深度访谈的整理，在团队刚起步、拿第一轮融资时就先聊上。\n\n比如跟进递归自我改进（RSI，让 AI 自己改代码、调训练方案）时，拆完公开基准实验发现：AI 做实验跑得很快，但在拿到历史最好成绩后继续试的 23 条路径里，有 18 条越改越差。执行进步得很快，但挑研究方向、决定什么时候停，目前还得靠人。顺着具体训练任务和算力卡点提前聊进去，和销售团队一起签下了多家年云订阅收入过千万的早期创业公司。",
      bodyEn: "Continuous tracking across top lab authors, post-training talent moves, and 50+ founder interviews—alongside empirical RSI benchmark analysis (18 of 23 trajectories degrading after peak)—enabled early engagement and multiple 8-figure RMB ARR accounts.",
      resultZh: "跑通高校与早期机构获客路径，贡献了数家年云订阅收入（ARR）过千万的创业客户"
    }
  },

  petals: {
    fast: {
      titleZh: "进入新领域快：五年陆续跨过六个方向",
      titleEn: "Ramping Fast Across Six Unfamiliar Domains",
      bodyZh: "本科在武大读心理学和会计，工作五年陆续进过组织战略、工业矿山、海外云市场、训练数据市场、具身硬件和写代码做软件。每进一个不熟悉的领域，我习惯先弄明白两件事：这件事本身是怎么运转的？整条链路上到底是谁在用、谁付钱？把这两点搞清楚，新行业就不会让人发怵。"
    },
    truth: {
      titleZh: "习惯找依据：连算卦都换数字 3-7-9 试过",
      titleEn: "Checking Evidence: Running 3-7-9 Controls on Everything",
      bodyZh: "听到含糊的大词或者没来由的数字，我总想多问一句依据在哪。平时哪怕玩性格测试或者传统命理，我也会故意把随机数字从 3 换成 7 再换成 9，看看对方是不是无论我给什么都能圆回来。工作里看数据供应商会查消融实验和后台日志，做内部文档推荐系统时也跑了 50 多轮盲测找错漏。"
    },
    transfer: {
      titleZh: "把旧经验带到新地方：心理、会计和写代码串在一起用",
      titleEn: "Bringing Old Skills Into New Problems",
      bodyZh: "以前学过的东西，换个地方往往意外好用。行为经济学讲人遇到多余步骤就会放弃，所以我自己写页面把查公司背景、看优先级和配方案放到同一屏；会计学教过怎么看关联交易和存货流向，我就用来核查硬件产业链里的互采和压货；做组织发展时看重分工边界和工作量，这些后来也都写进了系统的权限和排期提醒里。"
    },
    sixty: {
      titleZh: "不憋到十成才动：分清诚实和怕出错",
      titleEn: "Not Waiting for 100% Certainty Before Moving",
      bodyZh: "早年我习惯把每个细节都想透才敢开口提建议。后来慢慢把两件事分开了：只说自己真心认可的话，这是底线，不能丢；但非要百分百确定能成才开始干，很多时候只是怕犯错。想通之后，只要核心逻辑站得住、把握有六七成，就会先做出原型或者约人聊起来，剩下的边干边改。"
    },
    reflect: {
      titleZh: "学着别事必躬亲，也在工作外留出松弛空间",
      titleEn: "Letting Go of Overwork & Leaving Room to Breathe",
      bodyZh: "以前很容易事必躬亲，一份材料自己反复改十几遍，人很累，团队也难接手。现在我更愿意把心里那些标准写成 7 道检查脚本、新人交接清单和 30% 进度核对点，大家按清楚的规矩合作。工作之外自己做了 macOS 桌面小应用《灶神 1.0》和情绪冷静工具「缓一下」，也是提醒自己在密集思考之外留出喘气的节奏。"
    }
  },

  plates: {
    p017: {
      num: "第 017 幅 / 共 135 幅",
      titleZh: "谐波减速器：薄壁柔轮为什么靠变形工作？",
      img: "./assets/embodied-017.jpg",
      mythZh: "看到精密减速器国产替代毛利高、融资活跃，很容易顺手把这类核心零部件厂列进云算力的重点客户名单。",
      truthZh: "椭圆形波发生器把薄壁柔轮（比如 200 齿）撑变形，和刚性外圈（202 齿）咬合，每转一圈错开 2 个齿实现 1 比 100 减速；真正难在特种钢材疲劳寿命和热处理工艺。",
      bizZh: "硬件利润高不代表云算力买得多：这类制造厂研发时极少用大规模 GPU 训练，选客系统会自动把优先级调低，避免销售白跑。"
    },
    p001: {
      num: "第 001 幅 / 共 135 幅",
      titleZh: "具身智能怎样在真实物理世界完成任务？",
      img: "./assets/embodied-001.jpg",
      mythZh: "以为具身智能就是双足人形的外观，或者觉得有了端到端大模型就不再需要传统控制工程。",
      truthZh: "真实作业现场到处是遮挡、传感器噪声和关节力矩上限，得先定清楚合格标准和工作节拍，靠感知、规划、控制和实测反馈配合着纠偏。",
      bizZh: "客户付钱买的，是某个工位在规定节拍内稳定完成作业，先问清楚容错率和现场条件才能找准切入点。"
    },
    p035: {
      num: "第 035 幅 / 共 135 幅",
      titleZh: "空载演示与受载连续作业的差异",
      img: "./assets/embodied-035.jpg",
      mythZh: "看到演示视频里灵巧手张合很顺畅、能捏起空杯子，就以为这个团队已经能进产线规模交付了。",
      truthZh: "空载只测了运动学可达角度；真去拧螺丝或装配，反作用力会传到各个关节，连干几小时还要解决电机温升、接触磨损和打滑恢复。",
      bizZh: "真在攻克受载力控和异常恢复的团队，通常需要大量物理仿真数据和反复训练，是长期扩容 GPU 算力的好客户。"
    },
    p073: {
      num: "第 073 幅 / 共 135 幅",
      titleZh: "世界模型：画面逼真和物理准确不是一回事",
      img: "./assets/embodied-073.jpg",
      mythZh: "拿看文生视频的眼光去评判机器人世界模型，觉得分辨率越高、光影越细腻就越领先。",
      truthZh: "画面再逼真，只要算错杯底穿进桌面或者漏算夹爪微滑移，真机一样会撞坏工件；管不管用，要看它能不能算准接触时机和受力后果。",
      bizZh: "用来挑早期团队很好用：看他们的算力主要花在磨演示视频的观感，还是在降真机碰撞率和人工接管次数。"
    },
    p113: {
      num: "第 113 幅 / 共 135 幅",
      titleZh: "商业尽调：怎么看大额意向订单里的互采与压货",
      img: "./assets/embodied-113.jpg",
      mythZh: "看到新闻稿写着千台意向订单，就直接按宣布的销量去批长期折扣和紧缺算力。",
      truthZh: "早期产业链里常有共同投资方上下游互相采购，或者货发到渠道仓库根本没开机；把终端实际开机日志和分期回款对上，水分立刻看清。",
      bizZh: "把财务查账的习惯带进算力分配：一次性冲量单只给短期弹性资源，真正在跑、每月训练量实涨的团队优先保障主力卡池。"
    }
  }
};
