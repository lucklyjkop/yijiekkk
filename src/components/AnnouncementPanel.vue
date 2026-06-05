<template>
  <Transition name="settings">
    <div v-if="visible" class="theme-settings-screen">
      <!-- 背景层 -->
      <div class="background-layer">
        <div class="bg-image" :style="{ backgroundImage: `url(${startBg})` }"></div>
        <div class="bg-gradient"></div>
        <div class="bg-overlay"></div>
        <!-- 动态粒子特效 (爱心) -->
        <div class="particles-container">
          <div v-for="i in 25" :key="'heart-'+i" class="heart-particle" :style="getHeartStyle(i)">
            <i class="fas fa-heart"></i>
          </div>
        </div>
      </div>

      <!-- 圣女区域 -->
      <div class="maiden-container" @click="handleMaidenClick">
        <Transition name="bubble-fade">
          <div v-if="currentView === 'announcement'" class="speech-bubble">
            {{ announcementSpeechText }}
          </div>
          <div v-else-if="currentView === 'workshop'" class="speech-bubble workshop-bubble">
            欢迎来到创意工坊！在这里发现更多奇妙的世界吧~
          </div>
          <div v-else-if="currentView === 'agent'" class="speech-bubble agent-bubble">
            遇到困难了吗？可以问问万能的 Agent 助手哦！
          </div>
        </Transition>
        <img :src="isMaidenHappy ? maidenHappy : maidenNormal" class="maiden-image" :class="{ 'happy-bounce': isMaidenHappy }" alt="Maiden" />
        
        <!-- 点击特效爱心 -->
        <div v-if="showMaidenHearts" class="maiden-hearts">
          <i class="fas fa-heart heart-1"></i>
          <i class="fas fa-heart heart-2"></i>
          <i class="fas fa-heart heart-3"></i>
          <i class="fas fa-heart heart-4"></i>
        </div>
      </div>

      <div class="main-content">
        <!-- 主菜单视图 (卡片样式) -->
        <Transition name="fade-slide" mode="out-in">
          <div v-if="currentView === 'menu'" class="menu-view">
           <!-- 标题区域（糖果风） -->
           <div class="header-section candy-header" style="margin-bottom: 40px;">
             <div class="candy-floating-deco" aria-hidden="true">
               <i class="fas fa-cookie-bite deco-fly d1"></i>
               <i class="fas fa-ice-cream deco-fly d2"></i>
               <i class="fas fa-candy-cane deco-fly d3"></i>
               <i class="fas fa-heart deco-fly d4"></i>
               <i class="fas fa-star deco-fly d5"></i>
               <i class="fas fa-cookie deco-fly d6"></i>
             </div>
             <span class="candy-title-stripe" aria-hidden="true"></span>
             <h2 class="page-title candy-title">
               <span class="candy-title-text">游戏中心</span>
               <span class="candy-title-en">GAME CENTER</span>
             </h2>
             <div class="title-decoration-bar candy-stars">
               <i class="fas fa-star"></i>
               <i class="fas fa-star big"></i>
               <i class="fas fa-star"></i>
             </div>
           </div>

           <div class="card-menu-container">
             <!-- 最新公告卡片 -->
             <div class="setting-card announcement-card" @click="switchView('announcement')" @mouseenter="soundManager.playHover()">
               <div class="card-glow"></div>
               <div class="card-border"></div>
               <div class="card-frame">
                 <div class="frame-corner corner-tl"></div>
                 <div class="frame-corner corner-tr"></div>
                 <div class="frame-corner corner-bl"></div>
                 <div class="frame-corner corner-br"></div>
                 <div class="frame-line frame-line-top"></div>
                 <div class="frame-line frame-line-bottom"></div>
               </div>
               <div class="card-content">
                 <div class="setting-icon">
                   <i class="fas fa-scroll"></i>
                 </div>
                 <div class="setting-info">
                   <h3 class="setting-name">最新公告</h3>
                   <span class="setting-name-en">ANNOUNCEMENT</span>
                 </div>
                 <div class="setting-desc">
                   <p>查看更新日志、活动信息与游戏指南</p>
                 </div>
                 <div class="setting-status active">
                   <i class="fas fa-bell"></i> 查看
                 </div>
               </div>
             </div>

             <!-- 创意工坊卡片 -->
             <div class="setting-card workshop-card" @click="openWorkshopPanel" @mouseenter="soundManager.playHover()">
               <div class="card-glow"></div>
               <div class="card-border"></div>
               <div class="card-frame workshop-frame">
                 <div class="frame-corner corner-tl"></div>
                 <div class="frame-corner corner-tr"></div>
                 <div class="frame-corner corner-bl"></div>
                 <div class="frame-corner corner-br"></div>
                 <div class="frame-line frame-line-top"></div>
                 <div class="frame-line frame-line-bottom"></div>
               </div>
               <div class="card-content">
                 <div class="setting-icon">
                   <i class="fas fa-puzzle-piece"></i>
                 </div>
                 <div class="setting-info">
                   <h3 class="setting-name">创意工坊</h3>
                   <span class="setting-name-en">WORKSHOP</span>
                 </div>
                 <div class="setting-desc">
                   <p>探索、下载并分享玩家自制的世界书、种族与剧本</p>
                 </div>
                 <div class="setting-status active workshop-status">
                   <i class="fas fa-compass"></i> 探索
                 </div>
               </div>
             </div>

             <!-- Agent助手卡片 -->
             <div class="setting-card agent-card" @click="switchView('agent')" @mouseenter="soundManager.playHover()">
               <div class="card-glow"></div>
               <div class="card-border"></div>
               <div class="card-frame agent-frame">
                 <div class="frame-corner corner-tl"></div>
                 <div class="frame-corner corner-tr"></div>
                 <div class="frame-corner corner-bl"></div>
                 <div class="frame-corner corner-br"></div>
                 <div class="frame-line frame-line-top"></div>
                 <div class="frame-line frame-line-bottom"></div>
               </div>
               <div class="card-content">
                 <div class="setting-icon">
                   <i class="fas fa-robot"></i>
                 </div>
                 <div class="setting-info">
                   <h3 class="setting-name">Agent助手</h3>
                   <span class="setting-name-en">AI ASSISTANT</span>
                 </div>
                 <div class="setting-desc">
                   <p>与专属 AI 助手对话，获取攻略、设定解答与剧情建议</p>
                 </div>
                 <div class="setting-status active agent-status">
                   <i class="fas fa-comments"></i> 对话
                 </div>
               </div>
             </div>
           </div>
            
            <!-- 底部操作栏 (返回主标题 + 检查版本号) -->
            <div class="action-bar menu-action-bar" style="margin-top: 50px;">
              <button class="action-btn back-btn" @click="handleClose" @mouseenter="soundManager.playHover()">
                <i class="fas fa-arrow-left"></i>
                <span>返回主标题</span>
              </button>
              <button
                v-if="isNativeShellEnv"
                class="action-btn version-check-btn"
                :class="{ 'is-checking': otaIsChecking }"
                @click="handleVersionCheck"
                @mouseenter="soundManager.playHover()"
                :disabled="otaIsChecking"
              >
                <i :class="otaIsChecking ? 'fas fa-sync fa-spin' : 'fas fa-cloud-download-alt'"></i>
                <span>{{ otaIsChecking ? '检查中…' : '检查版本号' }}</span>
                <span v-if="currentVersionText" class="version-tag-inline">{{ currentVersionText }}</span>
              </button>
            </div>
          </div>

          <!-- 公告面板视图 -->
          <div v-else-if="currentView === 'announcement'" class="panel-view">
            <div class="header-section announcement-header">
              <div class="header-icon">
                <i class="fas fa-bullhorn"></i>
              </div>
              <h2 class="page-title">最新公告</h2>
              <p class="page-subtitle">ANNOUNCEMENT</p>
              <div class="title-decoration">
                <span class="deco-line"></span>
                <span class="deco-diamond"></span>
                <span class="deco-line"></span>
              </div>

              <!-- 提建议 / 返回公告 按钮 -->
              <div class="announcement-mode-action">
                <button
                  class="suggestion-mode-btn"
                  type="button"
                  @click="switchAnnouncementMode(announcementMode === 'suggestion' ? 'timeline' : 'suggestion')"
                  @mouseenter="soundManager.playHover()"
                >
                  <img
                    v-if="announcementMode !== 'suggestion'"
                    src="/Icons_Essential/v1.2/Icons/Pencil.png"
                    alt=""
                    class="suggestion-mode-icon"
                  />
                  <i v-else class="fas fa-scroll suggestion-mode-fa"></i>
                  <span>{{ announcementMode === 'suggestion' ? '返回公告' : '提建议' }}</span>
                </button>
              </div>
            </div>

            <div class="settings-card">
              <div class="card-border"></div>
              <div class="card-frame">
                <div class="frame-corner corner-tl"></div>
                <div class="frame-corner corner-tr"></div>
                <div class="frame-corner corner-bl"></div>
                <div class="frame-corner corner-br"></div>
              </div>

              <div class="panel-content">
                <div v-if="announcementMode === 'timeline'" class="config-group">
                  <h4 class="group-title">版本时间线</h4>
                  
                  <div class="timeline">
                    <div class="timeline-item">
                      <div class="timeline-date">2026.6.4 最新更新</div>
                      <div class="timeline-content">
                        <ul>
                          <li>优化了 NPC 页面布局与形象显示，大头像、小头像和详情排版更清晰。</li>
                          <li>NPC 新增经验条，经验显示已调整到 MP 蓝条下方。</li>
                          <li>优化变量预设，变量系统默认开启，并默认加入执行步骤。</li>
                          <li>世界演化预设全部加入角色认知防火墙，强化反全知与信息差约束。</li>
                          <li>人物互动内容会同步发送到冒险纪行正文输入框，方便继续推进剧情。</li>
                        </ul>
                      </div>
                    </div>

                    <div class="timeline-item">
                      <div class="timeline-date">2026.5.31 最新更新</div>
                      <div class="timeline-content">
                        <ul>
                          <li>更新了修仙区域：进入修仙区域后，1-10级约等于练气，11-15级约等于筑基，16-20级约等于结丹，21-25级约等于元婴，26-30级约等于化神；本地人进入无法回蓝，修仙者出来无法回灵。</li>
                          <li>更新了部分《诛仙》《仙逆》《凡人修仙传》《琼明神女录》《一念永恒》中的主要角色以及人气角色。</li>
                          <li>更新了战斗系统，可以在 user 详情页面中选择开启/关闭；同时需要去世界书中将战斗系统部分开启/关闭。</li>
                          <li>app 端同步更新，并推出一键生成 DLC。</li>
                          <li>优化了大量操作内容，世界大事、周围事件等超过3回合不变动就会直接删除，避免复读事件。</li>
                        </ul>
                      </div>
                    </div>

                    <div class="timeline-item">
                      <div class="timeline-date">2026.4.26</div>
                      <div class="timeline-content">
                        <ul>
                          <li>记忆系统热态编译新增关系网支持，角色之间的关系链路现在会被自动编织进热态记忆，剧情连贯性更上一层楼。</li>
                          <li>优化了记忆系统相关提示词，整体调度更精准、更稳定。</li>
                          <li>世界频道赠礼功能优化，赠送流程更顺畅、反馈更清晰。</li>
                          <li>存档系统优化，存读档的稳定性和速度都有提升。</li>
                          <li>大幅度优化了海量内容的处理与渲染，整体性能和体验显著提升。</li>
                        </ul>
                      </div>
                    </div>

                    <div class="timeline-item">
                      <div class="timeline-date">2026.4.23</div>
                      <div class="timeline-content">
                        <ul>
                          <li>联机模式大更新！彻底更改了联机模式的联网机制，大幅优化了联机体验，整体更稳定、更流畅。</li>
                          <li>新增了总结功能，可以对当前内容进行智能总结，方便回顾和整理。</li>
                          <li>更新了世界频道，现在可以在世界频道中与其他玩家交流互动。</li>
                          <li>联机模式整体体验优化，包括连接稳定性、消息同步等多方面改进。</li>
                        </ul>
                      </div>
                    </div>

                    <div class="timeline-item">
                      <div class="timeline-date">2026.4.22</div>
                      <div class="timeline-content">
                        <ul>
                          <li>这次继续优化、改善并更新了记忆系统，整体稳定性和使用体验都做了一轮调整。</li>
                          <li>记忆系统相关的整理、检索与触发链路也同步做了优化，尽量减少异常和错乱情况。</li>
                          <li>部分记忆表现与细节逻辑已经一起修补，后续游玩时整体会比之前更顺一些。</li>
                          <li>由于本轮对记忆系统做了较大的更新，请务必开新存档游玩，旧存档不建议继续沿用。</li>
                        </ul>
                      </div>
                    </div>

                    <div class="timeline-item">
                      <div class="timeline-date">2026.4.18</div>
                      <div class="timeline-content">
                        <ul>
                          <li>大更新推出了剧情线系统，现在可以在世界书设置中切换为剧情书。</li>
                          <li>支持 AI 设计剧情线，也支持 AI 扩充剧情线，相关能力都可以在剧情线设置中自行配置。</li>
                          <li>请务必点开剧情线设置看看，里面已经补了对应的玩法入口和详细配置项。</li>
                          <li>新增防剧透模式，未发生的剧情会被隐藏，不会提前看到后面的内容。</li>
                          <li>现在就可以自己设计更有趣的剧情线，按喜欢的节奏愉快玩耍了。</li>
                        </ul>
                      </div>
                    </div>

                    <div class="timeline-item">
                      <div class="timeline-date">2026.4.11</div>
                      <div class="timeline-content">
                        <ul>
                          <li>说明对大量内容进行优化以及修复，完善了部分细节</li>
                          <li>记忆系统优化，加快了本地编译的速度</li>
                          <li>记忆系统新增模式区分，分别为简单模式和满血模式，可以按需使用，简单模式速度提升百分之50并且只需要调用1次，不包含向量化功能</li>
                          <li>优化了进入存档中如果需要渲染大量前端内容的加载速度</li>
                        </ul>
                      </div>
                    </div>

                    <div class="timeline-item">
                      <div class="timeline-date">2026.4.7</div>
                      <div class="timeline-content">
                        <ul>
                          <li>更新了建议投稿功能，入口在公告页面右上角，可以许愿想更新的内容或者提出想要修改等的建议。</li>
                          <li>记忆系统大优化！！！再次进行了一波优化，现在是否需要向量化可由热编译LLM进行判断，并且现在远历史会以标题的形式进行发送并且支持检索。</li>
                          <li>优化了部分内容。</li>
                        </ul>
                      </div>
                    </div>

                    <div class="timeline-item">
                      <div class="timeline-date">2026.4.6</div>
                      <div class="timeline-content">
                        <ul>
                          <li>修复了偶发变量快照不是最新的问题，现在回退、重发和相关同步会更稳，不容易再吃到旧快照。</li>
                          <li>修复了记忆系统有时要刷新页面才能重新显示图谱的问题，图谱加载这块现在更稳定了。</li>
                          <li>修复了记忆系统热编译回退异常的问题，并把相关回退接口做了统一，后续行为会更一致。</li>
                          <li>优化了出生地选择页的显示效果，也顺手修了点击选择时容易别扭、容易点不准的问题。</li>
                          <li>优化了记忆系统里查询相关事件等内容的插入位置，现在整体顺序更合理，更符合实际发送逻辑。</li>
                          <li>另外还继续做了大量细节优化和更新，整体体验会比之前更顺一些。</li>
                        </ul>
                      </div>
                    </div>

                    <div class="timeline-item">
                      <div class="timeline-date">2026.4.5</div>
                      <div class="timeline-content">
                        <ul>
                          <li>更新完善了记忆系统，热编译以及记忆检索规划现在不再继续检索保留的原文内容，将记忆检索规划拆分为可开关的功能，默认关闭。</li>
                          <li>记忆老化新增可自定义，默认为2倍，为40层进行老化一次，自行调整倍率即可。</li>
                          <li>新增可视化工作流演示记忆系统的工作流程，点击节点可查看当前步骤的详情输出内容。</li>
                          <li>语义检索现在没有触发向量化的话将会直接跳过。</li>
                          <li>优化人物详情页面的字体，去除像素字，并且修复血量/魔力被当成属性渲染的bug。</li>
                        </ul>
                      </div>
                    </div>

                    <div class="timeline-item">
                      <div class="timeline-date">2026.4.3</div>
                      <div class="timeline-content">
                        <ul>
                          <li>这次对整体做了一轮大优化，很多地方都顺了一遍，体验比之前更流畅了。</li>
                          <li>重新发送的性能做了专门优化，现在回退重发更快更稳，不会再卡顿或者等半天了。</li>
                          <li>系统日志新增了调用详情查看功能，现在可以直观地看到每个任务的调用情况，哪些成功了、哪些失败了，一目了然，排查问题方便多了。</li>
                        </ul>
                      </div>
                    </div>

                    <div class="timeline-item">
                      <div class="timeline-date">2026.4.2</div>
                      <div class="timeline-content">
                        <ul>
                          <li>现在从旧楼层回退重发时，记忆摘要也会跟着一起回退了，不会再出现正文已经退回去、摘要还卡在后面继续叠加的情况。</li>
                          <li>热编译这边新加了一层对齐检查，发送前会先看看当前剧情和热态记忆有没有对上，尽量减少记忆错位和漏跟进。</li>
                          <li>提示词查看页面现在可以切换视图了，除了看提示词，也能直接切到模型调度统计图，看看这一局的模型调用情况。</li>
                        </ul>
                      </div>
                    </div>

                    <div class="timeline-item">
                      <div class="timeline-date">2026.3.29</div>
                      <div class="timeline-content">
                        <ul>
                          <li>开局现在可以自己创建重要人物啦！你可以把其他存档或者世界书里的人物直接导进来，还能让AI一键帮你自动生成，非常省事。</li>
                          <li>地图显示也变聪明了，如果你去了很多地方，现在地图上只会显示你视线范围内的地标，看着不会再乱糟糟的了。</li>
                          <li>另外还顺手修修补补了一堆小毛病，整体感觉更顺畅了。</li>
                        </ul>
                      </div>
                    </div>

                    <div class="timeline-item">
                      <div class="timeline-date">2026.3.27</div>
                      <div class="timeline-content">
                        <ul>
                          <li>这次又补了一批变量，任务、人物和一些运行中的状态信息记得更全了，后面联动和读取都会更顺。</li>
                          <li>任务系统继续做了一轮美化，任务书签、任务卷轴和详情展示都重新顺了一遍，看起来更协调，手机上看也更舒服。</li>
                          <li>顺手修了一批零碎问题，其中包括记忆系统开启后偶尔还会把整段历史原样发送出去的异常 bug，现在记忆压缩已经重新正常工作了。</li>
                          <li>另外还继续处理了一些界面和交互上的小毛病，整体稳定性比上一版更好。</li>
                        </ul>
                      </div>
                    </div>

                    <div class="timeline-item">
                      <div class="timeline-date">2026.3.26</div>
                      <div class="timeline-content">
                        <ul>
                          <li>新增了 ds 的 reasoner 消息格式兼容，现在这边也能更稳地对上了。</li>
                          <li>修复了种族包在 dlc 里明明选中了却还是导入错包的问题，现在会按你当前选中的那一包来导入。</li>
                          <li>地图显示效果又顺了一轮，看着更清楚，整体也更舒服了。</li>
                          <li>人物详情页面继续做了整理，信息看起来更顺手，不会像之前那样乱。</li>
                          <li>世界书和预设都加了新增按钮，现在可以直接新建，不用先导入一份再改。</li>
                        </ul>
                      </div>
                    </div>

                    <div class="timeline-item">
                      <div class="timeline-date">2026.3.23</div>
                      <div class="timeline-content">
                        <ul>
                          <li>这次把向量记忆这块狠狠干了一轮大的。现在不只是会提取记忆，还把检索这一整套也重新整理了，找旧内容的时候比之前更会抓重点，不容易一股脑塞一堆不相干的东西进来。</li>
                          <li>向量记忆现在多了很多实用功能。你可以自己手动挑楼层提取，也可以直接把已经提出来的向量记忆导出来备份，或者再导回去继续用，换设备或者备份存档都更方便了。</li>
                          <li>这次还给向量检索加了增强模式。打开以后，会先让模型帮你理解你现在到底在问什么，再去配合向量记忆一起找相关内容，所以像“她之前答应我的事”“上次那个地方”这种更绕一点的问题，现在更容易找对。</li>
                          <li>DLC 这一块也算是正式做大了。现在不只是多几个素材包，而是能把难度、时代、种族、天赋、地图、世界书、提示词这些内容整套接管过去，相当于能直接做一整套自己的异世界玩法。</li>
                          <li>如果你想玩新内容，这次很建议直接开新档。因为向量记忆、增强检索、DLC 接管和一堆底层逻辑都更新了，新档能最完整地吃到这波内容，体验会更顺。</li>
                          <li>除此之外还修了很多细碎问题，也顺手把一堆地方继续打磨了。整体来说，这次不只是补丁，而是整轮大更新，稳定性、可玩性和后续折腾空间都比之前明显往前推了一步。</li>
                        </ul>
                      </div>
                    </div>

                    <div class="timeline-item">
                      <div class="timeline-date">2026.3.19</div>
                      <div class="timeline-content">
                        <ul>
                          <li>隆重推出 Agent 助手功能！遇到不懂的设定或者卡关了，随时可以问它，它会给你超实用的剧情建议和攻略哦~</li>
                          <li>完善了画图的词汇解析，现在人物换装、外貌变化都能更准确地画出来了，画面效果更棒！</li>
                          <li>大幅优化了游戏刚开始加载时的速度，哪怕后期内容再多、特效再满，也能快速进游戏啦！</li>
                          <li>修复了大量影响体验的 bug，同时做了很多细节上的优化，现在玩起来更爽更顺畅了！</li>
                        </ul>
                      </div>
                    </div>

                    <div class="timeline-item">
                      <div class="timeline-date">2026.3.15</div>
                      <div class="timeline-content">
                        <ul>
                          <li>全面优化了正文优化功能，现在生成的内容质量更上一层楼，读起来更加流畅自然，体验直接拉满！</li>
                          <li>对其他各类预设也进行了全面完善和调优，整体表现更加稳定靠谱，用起来更顺手了</li>
                          <li>修复了变量系统中预设变量插入异常的问题，之前偶尔抽风的情况现在已经彻底搞定，稳如老狗！</li>
                          <li>新增向量重排序功能，检索结果的排列更加精准合理，相关内容优先展示，找东西再也不用大海捞针了！</li>
                          <li>还有一些零零碎碎的优化和修复，能改的都改了，继续打磨细节，争取让大家用得更舒服</li>
                        </ul>
                      </div>
                    </div>

                    <div class="timeline-item">
                      <div class="timeline-date">2026.3.13</div>
                      <div class="timeline-content">
                        <ul>
                          <li>新增世界演化主动互动玩法，你可以随时参与到演化进程中了！看哪边不爽就直接干预，主打一个随心所欲！</li>
                          <li>新增世界演化预设，自由定制你的世界发展方向，想怎么捏就怎么捏，世界由你做主！</li>
                          <li>重磅推出人物互动系统！现在你可以体验到超大型的galgame式互动玩法了，快去和喜欢的角色深入交流吧（滑稽</li>
                          <li>进行了大量底层优化和体验改善，这波稳了，绝对丝滑！</li>
                        </ul>
                      </div>
                    </div>

                    <div class="timeline-item">
                      <div class="timeline-date">2026.3.12</div>
                      <div class="timeline-content">
                        <ul>
                          <li>1.85版本来了，这次把世界演化又狠狠干了一轮，很多原本停着不动的东西现在会自己继续往前走，整个世界看起来终于更像真的在呼吸了</li>
                          <li>现在很多事件不只会在幕后推进，关键变化还会直接弹出来配上动画提醒，哪边出了大事、哪里开始起风了，一眼就能注意到</li>
                          <li>这回也把 NPC 的整套变量支持继续补全了，不只是说两句就算活着，而是真的会跟着经历、状态和处境一起变化，看起来更有“人已经活起来了”的感觉</li>
                          <li>提示词发送这一块也重新顺了一遍，该带上的信息更稳地带上，该接住的内容也更容易接住，整体跑起来会更顺、更贴剧情</li>
                          <li>另外还塞了不少细碎优化和体验润色，能修的都继续修，能顺的都继续顺，整体观感、流畅度和稳定性都比之前又往前抬了一截</li>
                        </ul>
                      </div>
                    </div>

                    <div class="timeline-item">
                      <div class="timeline-date">2026.2.27</div>
                      <div class="timeline-content">
                        <ul>
                          <li>联机系统阶段性完成：已打通“剧本编辑器 → 房间准备室 → 核心跑团界面”的完整流程</li>
                          <li>新增联机剧本编辑器：支持剧本设定、线索、预设人物卡编辑并本地持久化</li>
                          <li>房间准备室已支持人物卡互斥选取、OOC 聊天、房主踢人和开始跑团控制</li>
                          <li>核心跑团已接入 DM 代理流：由房主客户端调用本地 API 生成 DM 回复并控制回合</li>
                          <li>修复联机变量系统：解决新增变量异常、`varPatch` 目标映射不稳定、手动改变量污染剧情等问题</li>
                          <li>完成联机性能优化：剧情上限、输入长度裁剪、空闲房间回收、增量同步优先</li>
                          <li>热修准备室“剧本加载中”卡住问题：新增剧本主动补拉与判定修正，加载状态可自动恢复</li>
                        </ul>
                      </div>
                    </div>

                    <div class="timeline-item">
                      <div class="timeline-date">2026.2.26</div>
                      <div class="timeline-content">
                        <ul>
                          <li>【重要说明】由于运维操作失误，线上账号数据库被覆盖，历史账号数据未能完整保留，给大家造成困扰非常抱歉</li>
                          <li>受影响玩家请重新注册账号后继续游玩，我们会持续优化备份与容灾流程，避免类似问题再次发生</li>
                          <li>新增好友系统：支持按 UID/名称搜索联系人、发送/处理好友申请、查看好友列表与好友聊天</li>
                          <li>好友聊天已接入轻量记录策略：每组好友会话保留最近 10 条消息</li>
                          <li>账户档案已新增“异录好友”入口，可在档案内直接进行好友管理与聊天</li>
                        </ul>
                      </div>
                    </div>

                    <div class="timeline-item">
                      <div class="timeline-date">2026.2.25</div>
                      <div class="timeline-content">
                        <ul>
                          <li>修复了正文生成图片时，如果刷新页面图片会丢失，导致需要重新生成的问题</li>
                          <li>优化生图请求机制，为正文生图和人物画像生成添加了全局请求队列，一次仅生成一张图片，后续请求将显示“排队中”状态，避免并发请求过多</li>
                          <li>后端正式接入！新增注册验证码、云存档、账号档案系统，并且实装了真正的联机服务器</li>
                          <li>创意工坊 UI 重构！大幅度美化了浏览页面和发布作品页面的界面，修复了多项显示 bug</li>
                          <li>修复了玩家反馈的使用特定预设 API 时高级参数（如随机性）无法生效的 bug，现在所有的预设都能正确应用您保存的配置了</li>
                          <li>优化了针对 Google AI 系列模型的接口调用与隐藏设置，不再会因为不兼容的高级参数导致连不上 API 了</li>
                          <li>修改了部分页面手机端排版错乱、滚动遮挡等问题</li>
                        </ul>
                      </div>
                    </div>

                    <div class="timeline-item">
                      <div class="timeline-date">2026.2.24</div>
                      <div class="timeline-content">
                        <ul>
                          <li>新增 ComfyUI 图像生成引擎支持！现在可以在 "文生图设置" 中选择使用 ComfyUI 进行图片生成</li>
                          <li>ComfyUI 模式支持连接本地或远程服务，并可直接在界面选择模型、采样器、调度器及 VAE</li>
                          <li>ComfyUI 模式支持添加并管理多个 Lora 模型，支持自定义模型强度和 Clip 强度</li>
                          <li>实现了 NovelAI 和 ComfyUI 提示词隔离功能，可以为两种引擎分别配置并保存默认提示词</li>
                          <li>自动人物画像生成功能现已完整适配 ComfyUI 引擎</li>
                        </ul>
                      </div>
                    </div>

                    <div class="timeline-item">
                      <div class="timeline-date">2026.2.23</div>
                      <div class="timeline-content">
                        <ul>
                          <li>优化了人物画像生成的默认提示词模板，生成效果更好</li>
                          <li>人物画像生成现在会提取并发送完整的人物快照信息（包含属性、技能、装备等）</li>
                          <li>修复了正面/负面提示词无法生效的bug</li>
                          <li>任务调用支持流式传输了</li>
                        </ul>
                      </div>
                    </div>
                    
                    <div class="timeline-item">
                      <div class="timeline-date">之前版本</div>
                      <div class="timeline-content">
                        <p>欢迎来到《异界转生录》！近期更新内容：</p>
                        <ul>
                          <li>修复了部分已知问题</li>
                          <li>优化了游戏体验</li>
                          <li>新增了可爱的圣女头像公告栏！</li>
                        </ul>
                      </div>
                    </div>
                  </div>
                </div>

                <AnnouncementSuggestionPanel
                  v-else
                  :visible="visible && currentView === 'announcement' && announcementMode === 'suggestion'"
                />
              </div>

              <div v-if="announcementMode === 'timeline'" class="panel-footer support-footer">
                <button class="support-btn" @click="openDiscord" @mouseenter="soundManager.playHover()">
                  <div class="discord-icon-wrapper">
                    <i class="fab fa-discord"></i>
                  </div>
                  <div class="support-text">
                    <span class="support-main">为原帖点赞以支持更新</span>
                    <span class="support-sub">点赞越多，更新越多越快，请去点赞</span>
                  </div>
                  <i class="fas fa-chevron-right support-arrow"></i>
                </button>
              </div>
            </div>

            <!-- 底部操作栏 -->
            <div class="action-bar panel-action-bar">
              <button class="action-btn back-btn" @click="switchView('menu')" @mouseenter="soundManager.playHover()">
                <i class="fas fa-arrow-left"></i>
                <span>返回菜单</span>
              </button>
            </div>
          </div>


          <!-- Agent助手设置页 -->
          <div v-else-if="currentView === 'agent'" class="panel-view agent-view">
            <div class="header-section">
              <div class="header-icon" style="color: #38bdf8; border-color: rgba(56,189,248,0.3); background: rgba(56,189,248,0.1); box-shadow: 0 0 15px rgba(56,189,248,0.3);">
                <i class="fas fa-robot"></i>
              </div>
              <h2 class="page-title">Agent 助手设置</h2>
              <p class="page-subtitle">AI ASSISTANT SANCTUARY</p>
              <div class="title-decoration">
                <span class="deco-line" style="background: linear-gradient(90deg, transparent, #38bdf8);"></span>
                <span class="deco-diamond" style="background: #38bdf8; box-shadow: 0 0 8px rgba(56,189,248,0.4);"></span>
                <span class="deco-line" style="background: linear-gradient(90deg, #38bdf8, transparent);"></span>
              </div>
            </div>

            <div class="settings-card">
              <div class="card-border" style="border-color: rgba(56,189,248,0.2);"></div>
              
              <div class="panel-content agent-settings-content">
                <AgentAssistantSettingsPanel
                  compact
                  save-button-text="保存圣女设置"
                />

                <div class="agent-settings-note">
                  <div class="note-icon">✦</div>
                  <div class="note-content">
                    <p class="note-title">游戏内将切换为常驻圣女入口</p>
                    <p class="note-desc">
                      开始页依然保留公告圣女角标；进入游戏后，屏幕中间会出现可拖拽的 Agent 圣女，拖到四角还能隐藏，点击即可打开手机式助手页面。
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <!-- 底部操作栏 -->
            <div class="action-bar panel-action-bar">
              <button class="action-btn back-btn" @click="switchView('menu')" @mouseenter="soundManager.playHover()">
                <i class="fas fa-arrow-left"></i>
                <span>返回菜单</span>
              </button>
            </div>
          </div>
        </Transition>
      </div>
    </div>
  </Transition>

  <!-- 创意工坊（动画期间已挂载预加载，由 isWorkshopRevealed 控制可见与入场动画） -->
  <WorkshopPanel
    v-if="showWorkshopModal"
    ref="workshopPanelRef"
    class="workshop-reveal-target"
    :class="{ 'is-revealed': isWorkshopRevealed }"
    @close="handleWorkshopClose"
  />

  <!-- 创意工坊蛋糕过渡动画 -->
  <CakeTransition :visible="showCakeTransition" @done="onCakeTransitionDone" />

  <!-- OTA 更新对话框（从游戏中心触发） -->
  <AppUpdateModal
    :visible="showOtaModal && !otaIsBackground"
    :phase="otaUiPhase"
    :info="otaUpdateInfo"
    :progress="otaProgress"
    :speed="otaSpeed"
    :eta="otaEta"
    :downloaded-size="otaDownloadedBytes"
    :last-error="otaLastError"
    :is-electron="otaIsElectron"
    :is-capacitor-app="otaIsCapacitorApp"
    @skip="handleOtaSkip"
    @apply="handleOtaApply"
    @restart="handleOtaRestart"
    @later="handleOtaLater"
    @background="otaGoBackground()"
  />
</template>

<script setup>
import { computed, ref, watch, nextTick } from 'vue'
import { soundManager } from '../utils/sound'
import startBg from '../assets/start_bg.jpg'
import maidenNormal from '../../holy_maiden_holding_heart_transparent.png'
import maidenHappy from '../../holy_maiden_happy_no_hand_transparent.png'
import WorkshopPanel from './WorkshopPanel.vue'
import CakeTransition from './CakeTransition.vue'
import AgentAssistantSettingsPanel from './AgentAssistantSettingsPanel.vue'
import AnnouncementSuggestionPanel from './AnnouncementSuggestionPanel.vue'
import AppUpdateModal from './AppUpdateModal.vue'
import { useAppUpdate } from '../composables/useAppUpdate'
import { useDialog } from '../composables/useDialog'
import { isNativeShell, isElectron, isCapacitorApp } from '../utils/native-shell'

const props = defineProps({
  visible: Boolean,
  autoOpenAnnouncement: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['close'])
const dialog = useDialog()

// ===== OTA 更新检查（仅原生壳显示）=====
const isNativeShellEnv = isNativeShell()
const {
  hasUpdate: otaHasUpdate,
  updateInfo: otaUpdateInfo,
  isChecking: otaIsChecking,
  downloadProgress: otaProgress,
  downloadSpeed: otaSpeed,
  downloadEta: otaEta,
  downloadedBytes: otaDownloadedBytes,
  lastError: otaLastError,
  phase: otaPhase,
  isElectron: otaIsElectron,
  isCapacitorApp: otaIsCapacitorApp,
  isBackgroundDownload: otaIsBackground,
  checkForUpdate: otaCheckForUpdate,
  applyUpdate: otaApplyUpdate,
  restartApp: otaRestartApp,
  skipUpdate: otaSkipUpdate,
  dismissUpdate: otaDismissUpdate,
  goBackgroundDownload: otaGoBackground
} = useAppUpdate()

const showOtaModal = ref(false)
const otaUiPhase = computed(() => {
  const p = otaPhase.value
  if (p === 'idle' || p === 'checking') return 'available'
  return p
})
const currentVersionText = ref('')

// 获取当前版本号显示
;(async () => {
  if (!isNativeShellEnv) return
  try {
    const bridge = typeof window !== 'undefined' ? window.yishijieUpdate : null
    if (bridge?.getBundleVersion) {
      const v = await bridge.getBundleVersion()
      currentVersionText.value = v ? `v${v}` : ''
    }
    if (!currentVersionText.value) {
      try {
        if (import.meta.env?.VITE_APP_VERSION) {
          currentVersionText.value = `v${import.meta.env.VITE_APP_VERSION}`
        }
      } catch {}
    }
  } catch {}
})()

async function handleVersionCheck() {
  soundManager.playClick()
  const info = await otaCheckForUpdate({ silent: false })
  if (info && otaHasUpdate.value) {
    showOtaModal.value = true
  } else if (!otaLastError.value) {
    dialog.alert('当前已是最新版本，无需更新。', '版本检查')
  } else {
    dialog.alert(otaLastError.value || '检查失败，请稍后重试。', '版本检查')
  }
}

function handleOtaSkip() {
  otaSkipUpdate()
  showOtaModal.value = false
}
async function handleOtaApply() {
  const r = await otaApplyUpdate()
  if (r.ok && r.type === 'bundle' && isElectron()) {
    await new Promise(resolve => setTimeout(resolve, 1000))
    await otaRestartApp()
  }
}
async function handleOtaRestart() {
  await otaRestartApp()
}
function handleOtaLater() {
  otaDismissUpdate()
  showOtaModal.value = false
}

const currentView = ref('announcement') // 'menu', 'announcement', 'agent'
const announcementMode = ref('timeline') // timeline | suggestion
const showWorkshopModal = ref(false)
const workshopPanelRef = ref(null)
const isMaidenHappy = ref(false)
const showMaidenHearts = ref(false)
const showCakeTransition = ref(false)
const isWorkshopRevealed = ref(false)

const announcementSpeechText = computed(() => {
  return announcementMode.value === 'suggestion'
    ? '有好点子就告诉我吧，我会帮你把建议送到管理员手中~'
    : '当前点赞为1w阶段，下次更新为1w5阶段'
})

// 监听打开状态
watch(() => props.visible, (newVal) => {
  if (newVal) {
    // 版本更新自动弹出时直接显示公告详情，手动点击时显示游戏中心菜单
    currentView.value = props.autoOpenAnnouncement ? 'announcement' : 'menu'
    announcementMode.value = 'timeline'
  }
})

function switchView(view) {
  soundManager.playClick()
  currentView.value = view
  if (view === 'announcement') {
    announcementMode.value = 'timeline'
  }
}

function switchAnnouncementMode(mode = 'timeline') {
  soundManager.playClick()
  announcementMode.value = mode === 'suggestion' ? 'suggestion' : 'timeline'
}

function isAndroidNative() {
  try {
    if (import.meta.env?.BUILD_TARGET === 'capacitor') return true
    if (typeof window !== 'undefined' && window.Capacitor?.isNativePlatform?.()) return true
  } catch {}
  return false
}

function openWorkshopPanel() {
  soundManager.playClick()
  const token = localStorage.getItem('yishijie_token')
  if (!token) {
    dialog.alert('请先登录', '请先在开始界面右下角进行账号登录，再访问创意工坊。')
    return
  }
  // 启动蛋糕过渡动画（所有平台统一体验）
  showCakeTransition.value = true
  isWorkshopRevealed.value = false
  // 同时立即挂载 WorkshopPanel，让其在动画期间完成首屏初始化（fetch 列表等）
  // 工坊本身位于动画下层（z-index 210 < 9999），不会被看到，但已开始 mounted 生命周期
  showWorkshopModal.value = true
}

function onCakeTransitionDone() {
  // 蛋糕动画收尾时触发工坊入场（缩放淡入）
  isWorkshopRevealed.value = true
  showCakeTransition.value = false
}

function handleWorkshopClose() {
  showWorkshopModal.value = false
  isWorkshopRevealed.value = false
}

function handleMaidenClick() {
  if (isMaidenHappy.value) return;
  soundManager.playClick()
  isMaidenHappy.value = true;
  showMaidenHearts.value = true;
  
  setTimeout(() => {
    isMaidenHappy.value = false;
    showMaidenHearts.value = false;
  }, 3000);
}

function handleClose() {
  soundManager.playClick()
  emit('close')
}

function openDiscord() {
  soundManager.playClick()
  window.open('https://discord.com/channels/1134557553011998840/1466037119926407340', '_blank')
}

function normalizeAnnouncementViewForAgent(value = '') {
  const text = String(value || '').trim().toLowerCase()
  if (['menu', 'home', '公告中心', '游戏中心'].includes(text)) return 'menu'
  if (['announcement', 'announcements', 'updates', '公告', '最新公告', '更新日志'].includes(text)) return 'announcement'
  if (['agent', 'agent_settings', '圣女设置', 'agent设置', 'agent助手设置'].includes(text)) return 'agent'
  return 'menu'
}

function getAgentState() {
  const workshopState = workshopPanelRef.value?.getAgentState?.() || null

  if (showWorkshopModal.value && workshopState?.activePanelId) {
    return {
      activePanelId: workshopState.activePanelId,
      activePanelLabel: workshopState.activePanelLabel || '创意工坊',
      groups: Array.isArray(workshopState.groups) ? workshopState.groups : [],
      currentView: currentView.value,
      showWorkshopModal: true
    }
  }

  const viewLabelMap = {
    menu: '公告中心',
    announcement: '最新公告',
    agent: 'Agent 助手设置'
  }

  const groups = []
  if (currentView.value === 'menu') {
    groups.push({
      label: '公告中心入口',
      items: [
        { name: '最新公告', description: '查看版本时间线与更新日志' },
        { name: '创意工坊', description: '浏览和导入玩家作品' },
        { name: 'Agent 助手设置', description: '调整开始页圣女设置' }
      ]
    })
  } else if (currentView.value === 'announcement') {
    groups.push({
      label: announcementMode.value === 'suggestion' ? '建议反馈' : '公告内容',
      items: announcementMode.value === 'suggestion'
        ? [
            { name: '提交建议', description: '输入建议内容并上传最多 3 张图片' },
            { name: '管理员回信', description: '通过信封查看管理员回复内容' },
            { name: '消息进度', description: '查看发送、受理、采纳或拒绝、回信等流程状态' }
          ]
        : [
            { name: '版本时间线', description: '查看历史更新记录' },
            { name: '点赞支持', description: '跳转原帖支持更新' },
            { name: '提建议', description: '切换到建议输入栏并向管理员提交反馈' }
          ]
    })
  } else if (currentView.value === 'agent') {
    groups.push({
      label: 'Agent 设置说明',
      items: [
        { name: '保存圣女设置', description: '更新开始页与游戏内圣女配置' }
      ]
    })
  }

  return {
    activePanelId: `start.announcement.${currentView.value === 'agent' ? 'agent_settings' : currentView.value === 'announcement' ? 'updates' : 'menu'}`,
    activePanelLabel: viewLabelMap[currentView.value] || '公告中心',
    currentView: currentView.value,
    showWorkshopModal: showWorkshopModal.value === true,
    groups
  }
}

function switchViewForAgent(view = 'menu') {
  const nextView = normalizeAnnouncementViewForAgent(view)
  currentView.value = nextView
  if (nextView === 'announcement') {
    announcementMode.value = 'timeline'
  }
  return `已打开${nextView === 'announcement' ? '最新公告' : nextView === 'agent' ? 'Agent 助手设置' : '公告中心'}。`
}

async function openWorkshopForAgent(payload = {}) {
  const token = localStorage.getItem('yishijie_token')
  if (!token) {
    throw new Error('当前未登录，无法打开创意工坊。')
  }
  currentView.value = 'menu'
  showWorkshopModal.value = true
  await nextTick()

  const targetId = String(payload?.targetId || '').trim()

  if (targetId === 'start.workshop.upload' && workshopPanelRef.value?.openUploadModalForAgent) {
    return workshopPanelRef.value.openUploadModalForAgent(payload)
  }
  if (targetId === 'start.workshop.preview' && workshopPanelRef.value?.openPreviewForAgent) {
    return workshopPanelRef.value.openPreviewForAgent(payload)
  }
  if (payload?.tab && workshopPanelRef.value?.switchTabForAgent) {
    return workshopPanelRef.value.switchTabForAgent(payload.tab)
  }
  return '已打开创意工坊。'
}

function getHeartStyle(i) {
  const size = Math.random() * 12 + 8;
  const left = Math.random() * 100;
  const delay = Math.random() * 8;
  const duration = Math.random() * 6 + 6;
  return {
    left: `${left}%`,
    fontSize: `${size}px`,
    animationDelay: `${delay}s`,
    animationDuration: `${duration}s`
  }
}

defineExpose({
  getAgentState,
  switchViewForAgent,
  openWorkshopForAgent
})
</script>

<style scoped>
.theme-settings-screen {
  --gold-primary: #d4a853;
  --gold-light: #f0d89a;
  --gold-glow: rgba(212, 168, 83, 0.4);
  --bg-dark: #0f0f1a;
  --text-primary: #ffffff;
  --text-secondary: rgba(255, 255, 255, 0.7);
  --text-dim: rgba(255, 255, 255, 0.4);
  --glass-bg: rgba(255, 255, 255, 0.05);
  --glass-border: rgba(255, 255, 255, 0.1);
  
  position: fixed;
  inset: 0;
  background: var(--bg-dark);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 200;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
}

.background-layer { position: absolute; inset: 0; z-index: 0; overflow: hidden; }
.bg-image {
  position: absolute; inset: 0;
  background-size: cover;
  background-position: center;
  filter: blur(18px) brightness(0.42) saturate(0.85);
  transform: scale(1.12);
}
/* 温暖奶油色径向渐变（与项目金色主题协调） */
.bg-gradient {
  position: absolute; inset: 0;
  background:
    radial-gradient(ellipse at 50% 32%, rgba(58, 42, 26, 0.55) 0%, rgba(40, 30, 20, 0.78) 60%, rgba(26, 20, 16, 0.92) 100%),
    radial-gradient(ellipse at 50% 32%, rgba(244, 220, 170, 0.18) 0%, transparent 55%);
}
/* 微型糖点 + 斜向暖光条纹（低饱和度，不抢戏） */
.bg-overlay {
  position: absolute; inset: -10%;
  background:
    repeating-linear-gradient(-22deg, transparent 0 36px, rgba(244, 220, 170, 0.04) 36px 72px),
    radial-gradient(rgba(244, 220, 170, 0.18) 1.6px, transparent 1.6px) 0 0 / 26px 26px;
  opacity: 0.65;
  animation: candy-stripes-slide 12s linear infinite;
}
@keyframes candy-stripes-slide { to { background-position: 72px 0, 0 0; } }

/* 圣女区域 */
.maiden-container {
  position: absolute;
  left: 5%;
  bottom: 10%;
  width: 300px;
  cursor: pointer;
  z-index: 20;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.speech-bubble {
  background: #fff;
  color: #1a1410;
  border: 3px solid #1a1410;
  border-radius: 28px 28px 24px 8px;
  padding: 14px 18px;
  font-family: 'Noto Sans SC', sans-serif;
  font-size: 14px;
  font-weight: 900;
  line-height: 1.55;
  box-shadow: 4px 4px 0 #FFD32A, 7px 7px 0 #1a1410;
  margin-bottom: 24px;
  position: relative;
  text-align: center;
  width: 280px;
  animation: floatBubble 3s ease-in-out infinite;
  transform: rotate(-1.2deg);
}
.speech-bubble.workshop-bubble {
  border-radius: 24px 28px 8px 28px;
  box-shadow: 4px 4px 0 #00D4E0, 7px 7px 0 #1a1410;
  transform: rotate(1deg);
}
.speech-bubble.agent-bubble {
  border-radius: 28px 24px 28px 28px;
  box-shadow: 4px 4px 0 #FF5783, 7px 7px 0 #1a1410;
  transform: rotate(-0.8deg);
}

.speech-bubble::before {
  content: '';
  position: absolute;
  bottom: -16px;
  left: 50%;
  transform: translateX(-50%);
  border-left: 14px solid transparent;
  border-right: 14px solid transparent;
  border-top: 14px solid #1a1410;
  z-index: 1;
}

.speech-bubble::after {
  content: '';
  position: absolute;
  bottom: -10px;
  left: 50%;
  transform: translateX(-50%);
  border-left: 10px solid transparent;
  border-right: 10px solid transparent;
  border-top: 10px solid #fff;
  z-index: 2;
}

@keyframes floatBubble {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-5px); }
}

.maiden-image {
  width: 250px;
  height: auto;
  object-fit: contain;
  transition: all 0.3s ease;
  filter: drop-shadow(0 0 15px rgba(212, 168, 83, 0.3));
}

.maiden-image:hover {
  transform: scale(1.05);
  filter: drop-shadow(0 0 25px rgba(212, 168, 83, 0.5));
}

.happy-bounce {
  animation: maidenBounce 0.5s cubic-bezier(0.36, 0, 0.66, -0.56) infinite alternate;
}

@keyframes maidenBounce {
  0% { transform: translateY(0) scale(1.05); }
  100% { transform: translateY(-15px) scale(1.05); }
}

.maiden-hearts {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 100%;
  height: 100%;
  pointer-events: none;
}

.maiden-hearts i {
  position: absolute;
  color: #ff4d4d;
  font-size: 24px;
  opacity: 0;
  filter: drop-shadow(0 0 5px rgba(255, 77, 77, 0.5));
}

.heart-1 { top: 20%; left: 10%; animation: popHeart 1s ease-out forwards; }
.heart-2 { top: 10%; right: 20%; animation: popHeart 1s ease-out 0.2s forwards; }
.heart-3 { top: 40%; right: 10%; animation: popHeart 1s ease-out 0.4s forwards; }
.heart-4 { top: 30%; left: 0%; animation: popHeart 1s ease-out 0.1s forwards; }

@keyframes popHeart {
  0% { transform: scale(0) translateY(0) rotate(-20deg); opacity: 1; }
  50% { transform: scale(1.5) translateY(-20px) rotate(10deg); opacity: 0.8; }
  100% { transform: scale(1) translateY(-40px) rotate(20deg); opacity: 0; }
}

/* 动态爱心粒子 */
.particles-container { position: absolute; inset: 0; overflow: hidden; pointer-events: none; z-index: 5; }
.heart-particle {
  position: absolute;
  bottom: -50px;
  color: rgba(212, 168, 83, 0.4);
  animation: floatHeart linear infinite;
  filter: drop-shadow(0 0 5px rgba(212, 168, 83, 0.5));
}
@keyframes floatHeart {
  0% { transform: translateY(0) scale(0.8) rotate(0deg); opacity: 0; }
  20% { opacity: 0.8; }
  80% { opacity: 0.5; }
  100% { transform: translateY(-100vh) scale(1.2) rotate(360deg); opacity: 0; }
}

.main-content { position: relative; z-index: 10; width: 100%; max-width: 1000px; display: flex; flex-direction: column; padding: 20px; height: 90vh; justify-content: center; }

/* 视图切换动画 */
.fade-slide-enter-active, .fade-slide-leave-active {
  transition: all 0.3s ease;
}
.fade-slide-enter-from {
  opacity: 0;
  transform: translateY(20px);
}
.fade-slide-leave-to {
  opacity: 0;
  transform: translateY(-20px);
}

.menu-view, .panel-view {
  display: flex;
  flex-direction: column;
  height: 100%;
  width: 100%;
}

.menu-view {
  justify-content: center;
  align-items: center;
}

/* ╔══════════════════════════════════════════════════════════╗
   ║   游戏中心 · 糖果蛋糕二次元美化（与 CakeTransition 同系）  ║
   ╚══════════════════════════════════════════════════════════╝ */

/* ── 标题区 ── */
.candy-header {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 14px;
  padding-top: 12px;
}
.candy-floating-deco {
  position: absolute;
  inset: -30px -40px -10px -40px;
  pointer-events: none;
}
.candy-floating-deco .deco-fly {
  position: absolute;
  font-size: 22px;
  opacity: 0.92;
  filter: drop-shadow(2px 2px 0 rgba(26,20,16,0.45));
  animation: candy-deco-float 4.5s ease-in-out infinite;
}
.candy-floating-deco .d1 { top: 0; left: 6%; color: #FF5783; animation-delay: 0s; }
.candy-floating-deco .d2 { top: -10px; right: 12%; color: #FFD32A; font-size: 26px; animation-delay: 0.5s; }
.candy-floating-deco .d3 { top: 18px; left: 22%; color: #fff; animation-delay: 1s; }
.candy-floating-deco .d4 { top: 26px; right: 26%; color: #FF5783; animation-delay: 0.3s; font-size: 18px; }
.candy-floating-deco .d5 { top: -6px; left: 44%; color: #FFD32A; animation-delay: 0.8s; }
.candy-floating-deco .d6 { top: 38px; right: 4%; color: #7E3AC1; font-size: 24px; animation-delay: 1.2s; }
@keyframes candy-deco-float {
  0%, 100% { transform: translateY(0) rotate(0deg); }
  25% { transform: translateY(-8px) rotate(8deg); }
  50% { transform: translateY(-2px) rotate(-6deg); }
  75% { transform: translateY(-12px) rotate(10deg); }
}
.candy-title-stripe {
  position: absolute;
  top: 30%;
  left: 50%;
  transform: translateX(-50%) rotate(-3deg);
  width: 360px;
  max-width: 80vw;
  height: 18px;
  background: repeating-linear-gradient(90deg,
    #FFD32A 0 14px,
    #FF5783 14px 28px,
    #7E3AC1 28px 42px,
    #1DD1A1 42px 56px);
  border: 3px solid #1a1410;
  border-radius: 20px;
  box-shadow: 3px 3px 0 #1a1410;
  z-index: 1;
}
.candy-title {
  position: relative;
  z-index: 2;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  margin: 0 !important;
  font-size: 0;
  letter-spacing: 0 !important;
}
.candy-title-text {
  display: inline-block;
  background: #1a1410;
  color: #FFE8B0;
  font-family: 'Noto Sans SC', 'Arial Black', sans-serif;
  font-size: 32px;
  font-weight: 900;
  letter-spacing: 6px;
  padding: 10px 32px;
  border-radius: 40px;
  border: 4px solid #1a1410;
  box-shadow: 5px 5px 0 #FFD32A, 8px 8px 0 #1a1410;
  transform: rotate(-2deg);
  text-shadow: 2.5px 2.5px 0 #FF5783;
}
.candy-title-en {
  display: inline-block;
  background: #FFD32A;
  color: #1a1410;
  font-size: 11px;
  font-weight: 900;
  letter-spacing: 4px;
  padding: 3px 14px;
  border-radius: 16px;
  border: 2.5px solid #1a1410;
  box-shadow: 2.5px 2.5px 0 #1a1410;
  transform: rotate(2deg) translateY(2px);
}
.candy-stars {
  width: auto !important;
  height: auto !important;
  background: transparent !important;
  box-shadow: none !important;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  margin: 4px auto 0;
  color: #FFD32A;
  font-size: 14px;
  filter: drop-shadow(1.5px 1.5px 0 #1a1410);
}
.candy-stars .big { font-size: 22px; color: #FF5783; }
.candy-stars i { animation: candy-star-twinkle 2.4s ease-in-out infinite; }
.candy-stars i:nth-child(2) { animation-delay: 0.4s; }
.candy-stars i:nth-child(3) { animation-delay: 0.8s; }
@keyframes candy-star-twinkle {
  0%, 100% { transform: scale(1) rotate(0deg); }
  50% { transform: scale(1.25) rotate(20deg); }
}

/* ── 卡片容器 ── */
.card-menu-container {
  display: flex;
  justify-content: center;
  gap: 28px;
  width: 100%;
  max-width: 1000px;
  perspective: 1200px;
  flex-wrap: wrap;
  padding: 8px 0;
}

/* ── 糖果蛋糕卡片 ── */
.setting-card {
  --c-main: #FF5783;
  --c-sec: #FFD32A;
  --c-bg: #FFF6E8;
  --c-bg-2: #FFE8C2;
  --c-ink: #1a1410;

  position: relative;
  width: 240px;
  min-width: 200px;
  height: 340px;
  background: var(--c-bg);
  border-radius: 32px 24px 32px 24px;
  cursor: pointer;
  border: 4px solid var(--c-ink);
  box-shadow:
    5px 5px 0 var(--c-ink),
    9px 9px 0 var(--c-sec),
    14px 14px 22px rgba(0,0,0,0.18);
  transition: transform 0.42s cubic-bezier(0.175, 0.885, 0.32, 1.275),
              box-shadow 0.42s ease;
  overflow: hidden;
  backdrop-filter: none;
  flex-shrink: 0;
  transform: rotate(-1.8deg);
}
.setting-card.workshop-card {
  --c-main: #7E3AC1;
  --c-sec: #00D4E0;
  --c-bg: #F4ECFA;
  --c-bg-2: #E6D6F2;
  border-radius: 24px 32px 24px 32px;
  transform: rotate(0.8deg);
}
.setting-card.agent-card {
  --c-main: #0984E3;
  --c-sec: #FFD32A;
  --c-bg: #ECF6FF;
  --c-bg-2: #D4E9FA;
  border-radius: 28px;
  transform: rotate(-0.6deg);
}

.setting-card::before {
  content: '';
  position: absolute;
  inset: 0;
  background-image: radial-gradient(rgba(26,20,16,0.06) 1.4px, transparent 1.4px);
  background-size: 14px 14px;
  pointer-events: none;
  z-index: 0;
  border-radius: inherit;
}

/* 顶部"蛋糕切片"装饰（彩色冰淇淋顶） */
.setting-card::after {
  content: '';
  position: absolute;
  top: -28px;
  left: 50%;
  transform: translateX(-50%);
  width: 88%;
  height: 56px;
  background:
    radial-gradient(circle at 14% 80%, var(--c-main) 0 18px, transparent 19px),
    radial-gradient(circle at 38% 78%, var(--c-sec) 0 16px, transparent 17px),
    radial-gradient(circle at 62% 78%, var(--c-main) 0 18px, transparent 19px),
    radial-gradient(circle at 86% 80%, var(--c-sec) 0 16px, transparent 17px),
    linear-gradient(180deg, transparent 70%, var(--c-main) 70%);
  filter: drop-shadow(2px 3px 0 var(--c-ink));
  pointer-events: none;
  z-index: 1;
}

.setting-card:hover {
  transform: translateY(-6px) rotate(0deg) scale(1.02);
  box-shadow:
    7px 7px 0 var(--c-ink),
    12px 12px 0 var(--c-sec),
    18px 18px 28px rgba(0,0,0,0.22);
}

/* 卡片边框 ── 加一圈圆点环（糖针）*/
.card-border {
  position: absolute;
  inset: 6px;
  border: 2.5px dashed rgba(26, 20, 16, 0.18);
  border-radius: inherit;
  pointer-events: none;
  z-index: 1;
  transition: border-color 0.3s ease;
}
.setting-card:hover .card-border {
  border-color: var(--c-main);
}

/* 光晕（糖果光斑） */
.card-glow {
  position: absolute;
  width: 80px; height: 80px;
  top: -10px; right: -10px;
  background: var(--c-sec);
  border-radius: 50%;
  opacity: 0.28;
  filter: blur(2px);
  pointer-events: none;
  z-index: 0;
  animation: candy-glow-bob 3.5s ease-in-out infinite;
}
@keyframes candy-glow-bob {
  0%, 100% { transform: translateY(0) scale(1); }
  50% { transform: translateY(-6px) scale(1.08); }
}


/* ── 角标改为糖果圆点（隐藏原L角标，用伪装饰） ── */
.card-frame {
  position: absolute;
  inset: 14px;
  pointer-events: none;
  z-index: 2;
  opacity: 0;
}
.frame-corner, .frame-line { display: none; }

/* ── 内容区 ── */
.card-content {
  position: relative;
  z-index: 3;
  height: 100%;
  padding: 50px 18px 22px;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
}

/* ── 图标改为彩色糖果徽章 ── */
.setting-icon {
  width: 72px;
  height: 72px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 28px;
  color: #fff !important;
  background: var(--c-main);
  border: 3.5px solid var(--c-ink);
  border-radius: 50%;
  margin-bottom: 16px;
  box-shadow:
    3px 3px 0 var(--c-ink),
    inset 0 -4px 0 rgba(0,0,0,0.2),
    inset 0 3px 0 rgba(255,255,255,0.3);
  transform: rotate(-6deg);
  transition: transform 0.32s cubic-bezier(0.175, 0.885, 0.32, 1.275),
              box-shadow 0.32s ease;
  text-shadow: 1.5px 1.5px 0 rgba(0,0,0,0.35);
  position: relative;
}
.setting-icon::before {
  content: '';
  position: absolute;
  inset: -8px;
  background: var(--c-sec);
  border: 3px solid var(--c-ink);
  border-radius: 50%;
  z-index: -1;
  opacity: 0;
  transition: opacity 0.3s ease, transform 0.3s ease;
  transform: scale(0.8);
}
.setting-card:hover .setting-icon {
  transform: rotate(8deg) scale(1.1);
  box-shadow:
    4px 4px 0 var(--c-ink),
    inset 0 -4px 0 rgba(0,0,0,0.2),
    inset 0 3px 0 rgba(255,255,255,0.3);
}
.setting-card:hover .setting-icon::before {
  opacity: 0.45;
  transform: scale(1);
}

/* ── 名称（蛋糕牌匾）── */
.setting-info {
  margin-bottom: 14px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
}
.setting-name {
  display: inline-block;
  font-size: 18px;
  color: var(--c-ink);
  margin: 0;
  font-family: 'Noto Sans SC', 'Arial Black', sans-serif;
  font-weight: 900;
  letter-spacing: 2px;
  background: #fff;
  padding: 4px 14px;
  border-radius: 14px;
  border: 2.5px solid var(--c-ink);
  box-shadow: 2px 2px 0 var(--c-ink);
  transform: rotate(-1deg);
  transition: transform 0.25s ease, background 0.25s ease;
}
.setting-card:hover .setting-name {
  transform: rotate(0deg);
  background: var(--c-sec);
}
.setting-name-en {
  display: inline-block;
  font-size: 9px;
  font-weight: 900;
  color: #fff;
  letter-spacing: 2.5px;
  text-transform: uppercase;
  background: var(--c-main);
  padding: 2px 10px;
  border-radius: 10px;
  border: 2px solid var(--c-ink);
  box-shadow: 1.5px 1.5px 0 var(--c-ink);
  transform: rotate(2deg);
  text-shadow: 1px 1px 0 rgba(0,0,0,0.3);
}

/* ── 描述卡片（信纸感）── */
.setting-desc {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: 'Noto Sans SC', sans-serif;
  font-size: 12px;
  color: var(--c-ink);
  line-height: 1.6;
  opacity: 0.92;
  margin: 8px 6px 12px;
  padding: 10px 12px;
  background: rgba(255,255,255,0.7);
  border: 2px dashed rgba(26,20,16,0.3);
  border-radius: 14px;
}
.setting-card:hover .setting-desc {
  opacity: 1;
  border-color: var(--c-main);
  background: rgba(255,255,255,0.92);
}
.setting-desc p { margin: 0; font-weight: 600; }

/* ── 状态徽章（糖果按钮）── */
.setting-status {
  font-family: 'Noto Sans SC', sans-serif;
  font-size: 12px;
  font-weight: 900;
  letter-spacing: 1px;
  padding: 7px 18px;
  border-radius: 22px;
  border: 2.5px solid var(--c-ink);
  display: inline-flex;
  align-items: center;
  gap: 6px;
  transform: rotate(2deg);
  box-shadow: 2.5px 2.5px 0 var(--c-ink);
  transition: transform 0.25s cubic-bezier(0.175, 0.885, 0.32, 1.275),
              box-shadow 0.25s ease;
}
.setting-status.active {
  background: var(--c-main) !important;
  color: #fff !important;
  text-shadow: 1px 1px 0 rgba(0,0,0,0.35);
}
.setting-status.active i { color: var(--c-sec); }
.setting-status.workshop-status,
.setting-status.agent-status {
  background: var(--c-main) !important;
  color: #fff !important;
  text-shadow: 1px 1px 0 rgba(0,0,0,0.35);
}
.setting-card:hover .setting-status {
  transform: rotate(-2deg) translateY(-2px);
  box-shadow: 4px 4px 0 var(--c-ink);
}

.beta-ribbon {
  position: absolute;
  top: 24px;
  right: -35px;
  background: linear-gradient(90deg, #8b5cf6, #c084fc);
  color: white;
  padding: 6px 40px;
  font-size: 12px;
  font-weight: 900;
  letter-spacing: 2px;
  transform: rotate(45deg);
  z-index: 4;
  box-shadow: 0 2px 10px rgba(139, 92, 246, 0.5);
  text-shadow: 0 1px 2px rgba(0,0,0,0.3);
}

.header-section { text-align: center; margin-bottom: 20px; flex-shrink: 0; }
.announcement-header { position: relative; }
.header-icon { width: 50px; height: 50px; margin: 0 auto 10px; display: flex; align-items: center; justify-content: center; font-size: 24px; color: var(--gold-primary); background: rgba(212, 168, 83, 0.1); border: 1px solid rgba(212, 168, 83, 0.3); border-radius: 50%; box-shadow: 0 0 15px var(--gold-glow); }
.page-title { font-size: 28px; color: var(--text-primary); margin: 0 0 5px; letter-spacing: 2px; font-weight: 300; }
.page-subtitle { font-size: 11px; color: var(--text-dim); letter-spacing: 3px; margin-bottom: 10px; text-transform: uppercase; }
.title-decoration { display: flex; align-items: center; justify-content: center; gap: 10px; }
.deco-line { width: 40px; height: 1px; background: linear-gradient(90deg, transparent, var(--gold-primary)); }
.deco-line:last-child { background: linear-gradient(90deg, var(--gold-primary), transparent); }
.deco-diamond { width: 6px; height: 6px; background: var(--gold-primary); transform: rotate(45deg); box-shadow: 0 0 8px var(--gold-glow); }
.announcement-mode-action {
  position: absolute;
  top: 20px;
  right: 15px;
  z-index: 10;
}

.suggestion-mode-btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 20px;
  border: 1px solid rgba(212, 168, 83, 0.4);
  border-radius: 8px;
  background: rgba(15, 15, 26, 0.6);
  color: var(--gold-primary);
  font-size: 14px;
  font-weight: bold;
  letter-spacing: 1px;
  cursor: pointer;
  transition: all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1);
  box-shadow: inset 0 0 10px rgba(212, 168, 83, 0.05), 0 4px 10px rgba(0, 0, 0, 0.3);
  position: relative;
  overflow: hidden;
}

.suggestion-mode-btn::before {
  content: '';
  position: absolute;
  top: 0; left: -100%; width: 50%; height: 100%;
  background: linear-gradient(90deg, transparent, rgba(212, 168, 83, 0.2), transparent);
  transform: skewX(-20deg);
  transition: all 0.6s ease;
}

.suggestion-mode-btn:hover::before {
  left: 150%;
}

.suggestion-mode-btn:hover {
  background: rgba(212, 168, 83, 0.15);
  border-color: var(--gold-primary);
  transform: translateY(-2px);
  box-shadow: inset 0 0 15px rgba(212, 168, 83, 0.2), 0 6px 15px rgba(212, 168, 83, 0.3);
  color: #fff;
  text-shadow: 0 0 5px rgba(212, 168, 83, 0.5);
}

.suggestion-mode-btn:active {
  transform: translateY(1px);
  box-shadow: inset 0 0 5px rgba(212, 168, 83, 0.1), 0 2px 5px rgba(0, 0, 0, 0.3);
}

.suggestion-mode-icon {
  width: 18px;
  height: 18px;
  image-rendering: pixelated;
  filter: drop-shadow(0 2px 4px rgba(0,0,0,0.5));
}

.suggestion-mode-fa {
  font-size: 15px;
}

.settings-card { position: relative; background: var(--glass-bg); border-radius: 12px; backdrop-filter: blur(10px); display: flex; flex-direction: column; overflow: hidden; flex: 1; min-height: 0; }
.card-border { position: absolute; inset: 0; border: 1px solid var(--glass-border); border-radius: 12px; pointer-events: none; }
.card-frame { position: absolute; inset: 6px; pointer-events: none; opacity: 0.3; }
.frame-corner { position: absolute; width: 10px; height: 10px; }
.frame-corner::before, .frame-corner::after { content: ''; position: absolute; background: var(--gold-primary); }
.corner-tl { top: 0; left: 0; }
.corner-tl::before { width: 10px; height: 1px; top: 0; left: 0; }
.corner-tl::after { width: 1px; height: 10px; top: 0; left: 0; }
.corner-tr { top: 0; right: 0; }
.corner-tr::before { width: 10px; height: 1px; top: 0; right: 0; }
.corner-tr::after { width: 1px; height: 10px; top: 0; right: 0; }
.corner-bl { bottom: 0; left: 0; }
.corner-bl::before { width: 10px; height: 1px; bottom: 0; left: 0; }
.corner-bl::after { width: 1px; height: 10px; bottom: 0; left: 0; }
.corner-br { bottom: 0; right: 0; }
.corner-br::before { width: 10px; height: 1px; bottom: 0; right: 0; }
.corner-br::after { width: 1px; height: 10px; bottom: 0; right: 0; }

.panel-content { flex: 1; overflow-y: auto; padding: 30px; }
.config-group { margin-bottom: 20px; }
.group-title { font-size: 16px; color: var(--gold-primary); margin-bottom: 20px; border-bottom: 1px solid rgba(212, 168, 83, 0.2); padding-bottom: 10px; }

/* 时间线样式 */
.timeline { display: flex; flex-direction: column; gap: 20px; position: relative; padding-left: 15px; }
.timeline::before { content: ''; position: absolute; left: 0; top: 8px; bottom: 0; width: 2px; background: rgba(212, 168, 83, 0.2); }
.timeline-item { position: relative; padding-left: 20px; }
.timeline-item::before { content: ''; position: absolute; left: -19px; top: 6px; width: 10px; height: 10px; border-radius: 50%; background: var(--gold-primary); box-shadow: 0 0 8px var(--gold-glow); }
.timeline-date { font-size: 16px; font-weight: bold; color: var(--gold-primary); margin-bottom: 8px; letter-spacing: 1px; }
.timeline-content { color: var(--text-secondary); font-size: 14px; line-height: 1.6; background: rgba(0, 0, 0, 0.2); padding: 12px; border-radius: 8px; border: 1px solid rgba(212, 168, 83, 0.1); }
.timeline-content p { margin: 0 0 8px 0; }
.timeline-content ul { padding-left: 20px; margin: 0; }
.timeline-content li { margin-bottom: 4px; }

/* 底部支持按钮样式 */
.panel-footer.support-footer { padding: 16px 20px; border-top: 1px solid rgba(212, 168, 83, 0.2); background: rgba(212, 168, 83, 0.05); display: flex; justify-content: center; }
.support-btn {
  width: 100%;
  max-width: 420px;
  display: flex;
  align-items: center;
  justify-content: flex-start;
  gap: 18px;
  padding: 14px 20px;
  background: rgba(15, 15, 26, 0.7);
  border: 1px solid rgba(212, 168, 83, 0.3);
  border-radius: 12px;
  cursor: pointer;
  transition: all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1);
  box-shadow: inset 0 0 20px rgba(212, 168, 83, 0.05), 0 4px 10px rgba(0, 0, 0, 0.3);
  position: relative;
  overflow: hidden;
}
.support-btn::before {
  content: '';
  position: absolute;
  top: 0; left: -100%; width: 50%; height: 100%;
  background: linear-gradient(90deg, transparent, rgba(255,255,255,0.08), transparent);
  transform: skewX(-20deg);
  transition: all 0.6s ease;
}
.support-btn:hover::before {
  left: 150%;
}
.support-btn:hover {
  background: rgba(212, 168, 83, 0.15);
  border-color: var(--gold-primary);
  transform: translateY(-2px);
  box-shadow: inset 0 0 20px rgba(212, 168, 83, 0.15), 0 6px 15px rgba(212, 168, 83, 0.2);
}
.discord-icon-wrapper {
  width: 44px; height: 44px; border-radius: 50%;
  background: rgba(88, 101, 242, 0.15);
  display: flex; align-items: center; justify-content: center;
  border: 1px solid rgba(88, 101, 242, 0.3);
  box-shadow: 0 0 10px rgba(88, 101, 242, 0.2);
  transition: all 0.3s ease; flex-shrink: 0;
}
.support-btn:hover .discord-icon-wrapper {
  background: rgba(88, 101, 242, 0.25);
  border-color: rgba(88, 101, 242, 0.6);
  box-shadow: 0 0 15px rgba(88, 101, 242, 0.4);
  transform: scale(1.05);
}
.support-btn i.fa-discord {
  font-size: 28px;
  color: #5865F2;
  filter: drop-shadow(0 0 2px rgba(88, 101, 242, 0.8));
}
.support-text { flex: 1; display: flex; flex-direction: column; align-items: flex-start; gap: 5px; }
.support-main {
  font-size: 16px;
  font-weight: bold;
  color: var(--gold-light);
  letter-spacing: 1px;
  text-shadow: 0 2px 4px rgba(0,0,0,0.5);
}
.support-sub {
  font-size: 12px;
  color: var(--text-secondary);
}
.support-arrow {
  color: rgba(212, 168, 83, 0.5);
  font-size: 16px;
  transition: all 0.3s ease;
}
.support-btn:hover .support-arrow {
  color: var(--gold-primary);
  transform: translateX(4px);
}

.action-bar { margin-top: 20px; display: flex; justify-content: space-between; align-items: center; }
.action-btn { background: transparent; border: none; padding: 10px 20px; font-size: 16px; cursor: pointer; display: flex; align-items: center; gap: 12px; transition: all 0.3s; color: var(--text-secondary); opacity: 0.8; }
.action-bar.menu-action-bar { justify-content: center; flex-direction: column; gap: 12px; margin-top: 0; }
.action-bar.panel-action-bar { justify-content: center; }

.action-btn:hover { opacity: 1; color: var(--text-primary); text-shadow: 0 0 10px rgba(255,255,255,0.3); }

/* ── 游戏中心菜单：返回按钮糖果风 ── */
.menu-view .action-bar.menu-action-bar .back-btn {
  background: #1a1410;
  color: #FFE8B0;
  border: 3px solid #1a1410;
  border-radius: 30px;
  padding: 10px 26px;
  font-family: 'Noto Sans SC', sans-serif;
  font-weight: 900;
  font-size: 14px;
  letter-spacing: 2px;
  box-shadow: 4px 4px 0 #FFD32A, 7px 7px 0 #1a1410;
  transition: transform 0.25s cubic-bezier(0.175, 0.885, 0.32, 1.275),
              box-shadow 0.25s ease, background 0.25s ease;
  opacity: 1 !important;
  text-shadow: 1.5px 1.5px 0 #FF5783;
  transform: rotate(-1.5deg);
}
.menu-view .action-bar.menu-action-bar .back-btn:hover {
  background: #FF5783;
  color: #fff;
  transform: rotate(0deg) translateY(-2px);
  box-shadow: 5px 5px 0 #FFD32A, 9px 9px 0 #1a1410;
  text-shadow: 1.5px 1.5px 0 #1a1410;
}
.menu-view .action-bar.menu-action-bar .back-btn i {
  color: #FFD32A;
  filter: drop-shadow(1px 1px 0 #1a1410);
}
.menu-view .action-bar.menu-action-bar .back-btn:hover i {
  color: #FFD32A;
}

/* ── 检查版本号按钮 ── */
.menu-view .action-bar.menu-action-bar .version-check-btn {
  background: transparent;
  color: #8b7a5e;
  border: 2px dashed rgba(139, 122, 94, 0.4);
  border-radius: 20px;
  padding: 8px 22px;
  font-family: 'Noto Sans SC', sans-serif;
  font-weight: 700;
  font-size: 13px;
  letter-spacing: 1px;
  opacity: 1 !important;
  transition: all 0.3s ease;
  transform: none;
  box-shadow: none;
  text-shadow: none;
}
.menu-view .action-bar.menu-action-bar .version-check-btn:hover {
  background: rgba(212, 168, 83, 0.1);
  border-color: rgba(212, 168, 83, 0.6);
  color: #d4a853;
}
.menu-view .action-bar.menu-action-bar .version-check-btn:disabled {
  opacity: 0.7 !important;
  cursor: not-allowed;
}
.menu-view .action-bar.menu-action-bar .version-check-btn i {
  color: #d4a853;
  font-size: 14px;
}
.version-tag-inline {
  font-size: 11px;
  font-family: 'Courier New', Consolas, monospace;
  background: rgba(212, 168, 83, 0.15);
  color: #b88734;
  padding: 1px 6px;
  border-radius: 6px;
  margin-left: 4px;
}

/* 创意工坊占位样式 */
.workshop-content {
  display: flex;
  align-items: center;
  justify-content: center;
}

.agent-settings-content {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.agent-settings-note {
  display: flex;
  gap: 14px;
  align-items: flex-start;
  padding: 16px;
  border-radius: 16px;
  background: linear-gradient(180deg, rgba(56, 189, 248, 0.08), rgba(255, 255, 255, 0.06));
  border: 1px solid rgba(56, 189, 248, 0.18);
  box-shadow: inset 0 0 24px rgba(56, 189, 248, 0.06);
}

.note-icon {
  width: 36px;
  height: 36px;
  border-radius: 12px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #38bdf8;
  background: rgba(186, 230, 253, 0.12);
  border: 1px solid rgba(56, 189, 248, 0.2);
  font-size: 18px;
}

.note-content {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.note-title {
  margin: 0;
  font-size: 15px;
  font-weight: 700;
  color: #d8f2ff;
  letter-spacing: 1px;
}

.note-desc {
  margin: 0;
  font-size: 13px;
  line-height: 1.7;
  color: rgba(223, 242, 255, 0.75);
}

.workshop-placeholder {
  text-align: center;
  color: var(--text-secondary);
  padding: 40px 20px;
}

.placeholder-icon {
  font-size: 48px;
  color: #a78bfa;
  opacity: 0.5;
  margin-bottom: 20px;
  animation: floatIcon 3s ease-in-out infinite;
}

@keyframes floatIcon {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-10px); }
}

.workshop-placeholder h3 {
  font-size: 24px;
  color: #eaddff;
  margin-bottom: 10px;
}

.workshop-placeholder p {
  font-size: 14px;
  color: var(--text-dim);
  max-width: 400px;
  margin: 0 auto 30px;
  line-height: 1.6;
}

.placeholder-features {
  display: flex;
  justify-content: center;
  gap: 20px;
}

.feature-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  padding: 15px;
  background: rgba(167, 139, 250, 0.05);
  border: 1px solid rgba(167, 139, 250, 0.2);
  border-radius: 12px;
  transition: all 0.3s ease;
}

.feature-item:hover {
  background: rgba(167, 139, 250, 0.1);
  border-color: rgba(167, 139, 250, 0.4);
  transform: translateY(-5px);
}

.feature-item i {
  font-size: 24px;
}

.feature-item span {
  font-size: 12px;
}

.bubble-fade-enter-active, .bubble-fade-leave-active {
  transition: opacity 0.3s ease, transform 0.3s ease;
}
.bubble-fade-enter-from, .bubble-fade-leave-to {
  opacity: 0;
  transform: translateY(10px);
}

.settings-enter-active, .settings-leave-active { transition: opacity 0.4s ease; }
.settings-enter-from, .settings-leave-to { opacity: 0; }

@media (max-width: 768px) {
  .suggestion-mode-btn {
    padding: 6px 12px;
    font-size: 12px;
  }
  .card-menu-container {
    flex-direction: column;
    align-items: center;
    gap: 16px;
    padding: 0 20px;
  }
  .setting-card {
    width: 100%;
    max-width: 340px;
    height: 100px;
    flex-direction: row;
    padding: 0;
    flex-shrink: 0;
  }
  .card-content {
    flex-direction: row;
    align-items: center;
    text-align: left;
    gap: 15px;
    padding: 0 20px;
    width: 100%;
  }
  .setting-icon {
    width: 44px;
    height: 44px;
    font-size: 20px;
    margin-bottom: 0;
    flex-shrink: 0;
  }
  .setting-info {
    margin-bottom: 0;
    flex: 1;
  }
  .setting-name {
    font-size: 16px;
  }
  .setting-name-en {
    font-size: 8px;
  }
  .setting-desc {
    display: none;
  }
  .setting-status {
    font-size: 10px;
    padding: 3px 10px;
    flex-shrink: 0;
  }
  .beta-ribbon {
    top: 12px;
    right: -30px;
    padding: 3px 30px;
    font-size: 9px;
  }

  .maiden-container {
    bottom: auto;
    top: 10px;
    left: -60px;
  }
  .speech-bubble {
    left: 40px;
  }
  .speech-bubble::before,
  .speech-bubble::after {
    left: calc(50% - 40px);
  }
}
</style>
