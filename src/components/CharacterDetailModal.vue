
<template>
  <Transition name="epic-char-modal">
    <div v-show="visible" class="pixel-modal-overlay" @click.self="close">
      <div class="epic-ambient-fx">
        <div class="ambient-glow"></div>
        <div class="ambient-particles">
          <div class="particle p1"></div><div class="particle p2"></div><div class="particle p3"></div>
          <div class="particle p4"></div><div class="particle p5"></div><div class="particle p6"></div>
        </div>
      </div>
      <div class="pixel-panel-container">
        <!-- Left Tabs -->
        <div class="pixel-tabs">
          <div class="pixel-tab" :class="{ active: currentTab === 'attributes' }" @click="switchTab('attributes')">
            <img src="/assets/pixel_ui/MenusBox_34x34.png" class="tab-bg" />
            <img src="/Icons_Essential/v1.2/Icons/Pencil.png" class="tab-icon-img" />
            <div class="tab-active-indicator" v-if="currentTab === 'attributes'">
              <img src="/assets/pixel_ui/CornerKnot_14x14.png" />
            </div>
          </div>
          <div class="pixel-tab" :class="{ active: currentTab === 'inventory' }" @click="switchTab('inventory')">
            <img src="/assets/pixel_ui/MenusBox_34x34.png" class="tab-bg" />
            <img src="/Icons_Essential/v1.2/Icons/Briefcase.png" class="tab-icon-img" />
            <div class="tab-active-indicator" v-if="currentTab === 'inventory'">
              <img src="/assets/pixel_ui/CornerKnot_14x14.png" />
            </div>
          </div>
          <div class="pixel-tab" :class="{ active: currentTab === 'equipment' }" @click="switchTab('equipment')">
            <img src="/assets/pixel_ui/MenusBox_34x34.png" class="tab-bg" />
            <img src="/Icons_Essential/v1.2/Icons/Necklace.png" class="tab-icon-img" />
            <div class="tab-active-indicator" v-if="currentTab === 'equipment'">
              <img src="/assets/pixel_ui/CornerKnot_14x14.png" />
            </div>
          </div>
          <div class="pixel-tab" :class="{ active: currentTab === 'secrets' }" @click="switchTab('secrets')">
            <img src="/assets/pixel_ui/MenusBox_34x34.png" class="tab-bg" />
            <img src="/Icons_Essential/v1.2/Icons/Book.png" class="tab-icon-img" />
            <div class="tab-active-indicator" v-if="currentTab === 'secrets'">
              <img src="/assets/pixel_ui/CornerKnot_14x14.png" />
            </div>
          </div>
          <div class="pixel-tab" :class="{ active: currentTab === 'talents' }" @click="switchTab('talents')">
            <img src="/assets/pixel_ui/MenusBox_34x34.png" class="tab-bg" />
            <img src="/Icons_Essential/v1.2/Icons/PotionRed.png" class="tab-icon-img" />
            <div class="tab-active-indicator" v-if="currentTab === 'talents'">
              <img src="/assets/pixel_ui/CornerKnot_14x14.png" />
            </div>
          </div>
          <div class="pixel-tab" :class="{ active: currentTab === 'settings' }" @click="switchTab('settings')">
            <img src="/assets/pixel_ui/MenusBox_34x34.png" class="tab-bg" />
            <img src="/Icons_Essential/v1.2/Icons/Gear.png" class="tab-icon-img" />
            <div class="tab-active-indicator" v-if="currentTab === 'settings'">
              <img src="/assets/pixel_ui/CornerKnot_14x14.png" />
            </div>
          </div>
          <div class="pixel-tab" @click="close">
            <img src="/assets/pixel_ui/MenusBox_34x34.png" class="tab-bg" />
            <img src="/Icons_Essential/v1.2/Icons/Exit.png" class="tab-icon-img" />
          </div>
        </div>

        <div
          v-if="characterInnerThoughts && currentTab !== 'attributes'"
          class="panel-thought-bubble"
          :class="{ expanded: isThoughtExpanded }"
          @click.stop="isThoughtExpanded = !isThoughtExpanded"
        >
          <div class="thought-text" :class="{ expanded: isThoughtExpanded }">"{{ characterInnerThoughts }}"</div>
        </div>

        <!-- Main Parchment -->
        <div class="pixel-parchment" :class="{ 'attributes-overview-mode': currentTab === 'attributes' }">
          <div class="fold-line-1"></div>
          <div class="fold-line-2"></div>
          <div class="epic-corner-deco tl"></div>
          <div class="epic-corner-deco tr"></div>
          <div class="epic-corner-deco bl"></div>
          <div class="epic-corner-deco br"></div>
          <!-- Header Info (Always Visible) -->
          <div class="pixel-header">
            <div class="portrait-section">
              <div class="portrait-box" @click="handlePortraitClick" @contextmenu.prevent="handlePortraitMenu" @touchstart.prevent="startLongPress" @touchend="endLongPress" @touchcancel="cancelLongPress" style="cursor: pointer;">
                <div class="portrait-content-layer">
                  <template v-if="isPortraitGenerating">
                    <img v-if="displayPortraitUrl" :src="displayPortraitUrl" class="portrait-inner-img is-generating" :class="{ 'is-default-icon': !hasCustomPortrait }" />
                    <i v-else class="fas fa-user portrait-placeholder is-generating"></i>
                    <div class="portrait-generating-overlay">
                      <div class="gen-spinner">
                        <i class="fas fa-palette fa-bounce"></i>
                      </div>
                      <div class="gen-text">{{ portraitGenStageText }}</div>
                    </div>
                  </template>
                  <template v-else>
                    <img v-if="displayPortraitUrl" :src="displayPortraitUrl" class="portrait-inner-img" :class="{ 'is-default-icon': !hasCustomPortrait }" />
                    <i v-else class="fas fa-user portrait-placeholder"></i>
                    <div class="portrait-hover-overlay">
                       <i class="fas fa-camera"></i>
                    </div>
                  </template>
                </div>
              </div>
              <div class="level-text">• {{ characterLevelLabel }} •<br/>{{ characterLevelValue }}</div>
              
              <!-- 移动端内心想法气泡 -->
              <div
                v-if="characterInnerThoughts"
                class="portrait-thought-bubble"
                :class="{ expanded: isThoughtExpanded }"
                @click.stop="isThoughtExpanded = !isThoughtExpanded"
              >
                <div class="thought-text" :class="{ expanded: isThoughtExpanded }">"{{ characterInnerThoughts }}"</div>
              </div>

              <div class="portrait-tags" style="display: flex; gap: 8px; margin-top: 5px; justify-content: center; flex-wrap: wrap;">
                <span class="pixel-tag" style="background: rgba(140, 115, 86, 0.2); border: 1px solid #8c7356; padding: 2px 6px; font-size: 14px; font-weight: bold; border-radius: 4px; color: #5d4037; box-shadow: inset 0 0 4px rgba(140,115,86,0.3);">
                  {{ characterAgeValue }}岁
                </span>
                <span class="pixel-tag" style="background: rgba(140, 115, 86, 0.2); border: 1px solid #8c7356; padding: 2px 6px; font-size: 14px; font-weight: bold; border-radius: 4px; color: #5d4037; box-shadow: inset 0 0 4px rgba(140,115,86,0.3);">
                  <i :class="genderDisplay.icon" :style="{ color: genderDisplay.color }"></i> {{ genderDisplay.label }}
                </span>
                <span class="pixel-tag" :style="{ background: rankDisplay.color + '18', border: '1px solid ' + rankDisplay.color, padding: '2px 6px', fontSize: '14px', fontWeight: 'bold', borderRadius: '4px', color: rankDisplay.color, boxShadow: 'inset 0 0 4px ' + rankDisplay.color + '30' }">
                  <i class="fas fa-medal" style="margin-right: 2px;"></i> {{ adventureRank }}
                </span>
              </div>
            </div>

            <div class="stats-section">
              <div class="char-name">
                • {{ characterName }} •
                <div v-if="characterTitle" style="font-size: 16px; font-weight: normal; color: #8c7356; letter-spacing: 1px; margin-top: 4px;">
                  < {{ characterTitle }} >
                </div>
              </div>
              
              <div class="stats-inner">
                <div class="bar-row">
                  <i class="fas fa-heart bar-icon" style="color: #ef4444; font-size: 16px; margin-right: 4px; text-shadow: 1px 1px 0 rgba(0,0,0,0.3);"></i>
                  <div class="bar-wrapper">
                    <img src="/assets/pixel_ui/ValueBar_128x16.png" class="bar-bg-img" />
                    <div class="bar-fill-container">
                      <img src="/assets/pixel_ui/ValueRed_120x8.png" class="bar-fill-img" :style="{ clipPath: `inset(0 ${100 - hpPercent}% 0 0)` }" />
                    </div>
                    <div class="bar-text">{{ currentHP }}/{{ maxHP }}</div>
                  </div>
                </div>

                <div class="bar-row">
                  <i class="fas fa-bolt bar-icon" style="color: #3b82f6; font-size: 16px; margin-right: 4px; text-shadow: 1px 1px 0 rgba(0,0,0,0.3);"></i>
                  <div class="bar-wrapper">
                    <img src="/assets/pixel_ui/ValueBar_128x16.png" class="bar-bg-img" />
                    <div class="bar-fill-container">
                      <img src="/assets/pixel_ui/ValueBlue_120x8.png" class="bar-fill-img" :style="{ clipPath: `inset(0 ${100 - mpPercent}% 0 0)` }" />
                    </div>
                    <div class="bar-text">{{ currentMP }}/{{ maxMP }}</div>
                  </div>
                </div>

                <div class="bar-row">
                  <i class="fas fa-star bar-icon" style="color: #f97316; font-size: 16px; margin-right: 4px; text-shadow: 1px 1px 0 rgba(0,0,0,0.3);"></i>
                  <div class="bar-wrapper">
                    <img src="/assets/pixel_ui/ValueBar_128x16.png" class="bar-bg-img" />
                    <div class="bar-fill-container">
                      <div class="exp-fill-img" :style="{ clipPath: `inset(0 ${100 - characterExpPercent}% 0 0)` }"></div>
                    </div>
                    <div class="bar-text">{{ characterExpLabel }} {{ characterExpValue }}/{{ characterExpCap }}</div>
                  </div>
                </div>

                <div class="wealth-row">
                  <div class="wealth-item">
                    <img src="/assets/pixel_ui/CoinIcon_16x18.png" class="wealth-icon" />
                    <span>{{ characterGoldValue }}$</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div class="pixel-divider"></div>

          <!-- Dynamic Content Area -->
          <div class="tab-content custom-scrollbar-wrapper">
            
            <!-- EQUIPMENT TAB -->
            <div v-if="currentTab === 'equipment'" class="tab-pane">
              <div class="pixel-divider-line">
                <span class="pixel-divider-text">• • • {{ characterEquipmentListTitle }} • • •</span>
              </div>
              <div class="equipment-grid">
                
                <div class="equip-slot-wrapper" @click="openEquipDetail('head')">
                  <div class="slot-label">• {{ characterEquipmentSlotLabels.head }} •</div>
                  <div class="pixel-slot" style="transform: scale(1.5); margin: 12px 0;">
                    <img src="/assets/pixel_ui/ItemBox_24x24.png" class="slot-bg" />
                    <img v-if="selectedItemSlot === 'head'" src="/assets/pixel_ui/HighlightSlot_26x26.png" class="slot-highlight" style="width: 26px; height: 26px;" />
                    <template v-if="getEquipItem('head')">
                      <i v-if="isIconClass(getEquipItem('head').icon || getEquipItem('head').图标)" :class="getEquipItem('head').icon || getEquipItem('head').图标 || getSlotIcon('head')" class="slot-item-icon" :style="getEquipColorStyle('head')" style="font-size: 16px;"></i>
                      <span v-else class="slot-item-icon" style="font-size: 16px; font-style: normal;" :style="getEquipColorStyle('head')">{{ getEquipItem('head').icon || getEquipItem('head').图标 }}</span>
                    </template>
                    <i v-else :class="getSlotIcon('head')" class="slot-item-icon" style="font-size: 16px; color: rgba(62, 39, 35, 0.4);"></i>
                  </div>
                  <div class="equip-name-label" :class="{ 'is-selected': selectedItemSlot === 'head' }" :style="selectedItemSlot !== 'head' ? getEquipColorStyle('head') : {}">{{ getEquipName('head') }}</div>
                </div>
                
                <div class="equip-slot-wrapper" @click="openEquipDetail('body')">
                  <div class="slot-label">• {{ characterEquipmentSlotLabels.body }} •</div>
                  <div class="pixel-slot" style="transform: scale(1.5); margin: 12px 0;">
                    <img src="/assets/pixel_ui/ItemBox_24x24.png" class="slot-bg" />
                    <img v-if="selectedItemSlot === 'body'" src="/assets/pixel_ui/HighlightSlot_26x26.png" class="slot-highlight" style="width: 26px; height: 26px;" />
                    <template v-if="getEquipItem('body')">
                      <i v-if="isIconClass(getEquipItem('body').icon || getEquipItem('body').图标)" :class="getEquipItem('body').icon || getEquipItem('body').图标 || getSlotIcon('body')" class="slot-item-icon" :style="getEquipColorStyle('body')" style="font-size: 16px;"></i>
                      <span v-else class="slot-item-icon" style="font-size: 16px; font-style: normal;" :style="getEquipColorStyle('body')">{{ getEquipItem('body').icon || getEquipItem('body').图标 }}</span>
                    </template>
                    <i v-else :class="getSlotIcon('body')" class="slot-item-icon" style="font-size: 16px; color: rgba(62, 39, 35, 0.4);"></i>
                  </div>
                  <div class="equip-name-label" :class="{ 'is-selected': selectedItemSlot === 'body' }" :style="selectedItemSlot !== 'body' ? getEquipColorStyle('body') : {}">{{ getEquipName('body') }}</div>
                </div>
                
                <div class="equip-slot-wrapper" @click="openEquipDetail('neck')">
                  <div class="slot-label">• {{ characterEquipmentSlotLabels.neck }} •</div>
                  <div class="pixel-slot" style="transform: scale(1.5); margin: 12px 0;">
                    <img src="/assets/pixel_ui/ItemBox_24x24.png" class="slot-bg" />
                    <img v-if="selectedItemSlot === 'neck'" src="/assets/pixel_ui/HighlightSlot_26x26.png" class="slot-highlight" style="width: 26px; height: 26px;" />
                    <template v-if="getEquipItem('neck')">
                      <i v-if="isIconClass(getEquipItem('neck').icon || getEquipItem('neck').图标)" :class="getEquipItem('neck').icon || getEquipItem('neck').图标 || getSlotIcon('neck')" class="slot-item-icon" :style="getEquipColorStyle('neck')" style="font-size: 16px;"></i>
                      <span v-else class="slot-item-icon" style="font-size: 16px; font-style: normal;" :style="getEquipColorStyle('neck')">{{ getEquipItem('neck').icon || getEquipItem('neck').图标 }}</span>
                    </template>
                    <i v-else :class="getSlotIcon('neck')" class="slot-item-icon" style="font-size: 16px; color: rgba(62, 39, 35, 0.4);"></i>
                  </div>
                  <div class="equip-name-label" :class="{ 'is-selected': selectedItemSlot === 'neck' }" :style="selectedItemSlot !== 'neck' ? getEquipColorStyle('neck') : {}">{{ getEquipName('neck') }}</div>
                </div>

                <div class="equip-slot-wrapper" v-if="!hasTwoHandedWeapon" @click="openEquipDetail('off_hand')" style="grid-column: 1;">
                  <div class="slot-label">• {{ characterEquipmentSlotLabels.off_hand }} •</div>
                  <div class="pixel-slot" style="transform: scale(1.5); margin: 12px 0;">
                    <img src="/assets/pixel_ui/ItemBox_24x24.png" class="slot-bg" />
                    <img v-if="selectedItemSlot === 'off_hand'" src="/assets/pixel_ui/HighlightSlot_26x26.png" class="slot-highlight" style="width: 26px; height: 26px;" />
                    <template v-if="getEquipItem('off_hand')">
                      <i v-if="isIconClass(getEquipItem('off_hand').icon || getEquipItem('off_hand').图标)" :class="getEquipItem('off_hand').icon || getEquipItem('off_hand').图标 || getSlotIcon('off_hand')" class="slot-item-icon" :style="getEquipColorStyle('off_hand')" style="font-size: 16px;"></i>
                      <span v-else class="slot-item-icon" style="font-size: 16px; font-style: normal;" :style="getEquipColorStyle('off_hand')">{{ getEquipItem('off_hand').icon || getEquipItem('off_hand').图标 }}</span>
                    </template>
                    <i v-else :class="getSlotIcon('off_hand')" class="slot-item-icon" style="font-size: 16px; color: rgba(62, 39, 35, 0.4);"></i>
                  </div>
                  <div class="equip-name-label" :class="{ 'is-selected': selectedItemSlot === 'off_hand' }" :style="selectedItemSlot !== 'off_hand' ? getEquipColorStyle('off_hand') : {}">{{ getEquipName('off_hand') }}</div>
                </div>
                
                <div class="equip-slot-wrapper" @click="openEquipDetail('main_hand')" :style="hasTwoHandedWeapon ? 'grid-column: 1 / span 3;' : 'grid-column: 2 / span 2;'">
                  <div class="slot-label">• {{ characterEquipmentSlotLabels.main_hand }} •</div>
                  <div class="pixel-slot" style="transform: scale(1.5); margin: 12px 0;">
                    <img src="/assets/pixel_ui/ItemBox_24x24.png" class="slot-bg" />
                    <img v-if="selectedItemSlot === 'main_hand'" src="/assets/pixel_ui/HighlightSlot_26x26.png" class="slot-highlight" style="width: 26px; height: 26px;" />
                    <template v-if="getEquipItem('main_hand')">
                      <i v-if="isIconClass(getEquipItem('main_hand').icon || getEquipItem('main_hand').图标)" :class="getEquipItem('main_hand').icon || getEquipItem('main_hand').图标 || getSlotIcon('main_hand')" class="slot-item-icon" :style="getEquipColorStyle('main_hand')" style="font-size: 16px;"></i>
                      <span v-else class="slot-item-icon" style="font-size: 16px; font-style: normal;" :style="getEquipColorStyle('main_hand')">{{ getEquipItem('main_hand').icon || getEquipItem('main_hand').图标 }}</span>
                    </template>
                    <i v-else :class="getSlotIcon('main_hand')" class="slot-item-icon" style="font-size: 16px; color: rgba(62, 39, 35, 0.4);"></i>
                  </div>
                  <div class="equip-name-label" :class="{ 'is-selected': selectedItemSlot === 'main_hand' }" :style="selectedItemSlot !== 'main_hand' ? getEquipColorStyle('main_hand') : {}">{{ getEquipName('main_hand') }}</div>
                </div>

              </div>
              
              <!-- 下方不显示物品栏，移除物品部分 -->
            </div>

            <!-- INVENTORY TAB -->
            <div v-else-if="currentTab === 'inventory'" class="tab-pane">
              <div class="pixel-divider-line">
                <span class="pixel-divider-text">• • • INVENTORY • • •</span>
              </div>
              <div class="inv-filter-group" style="display: flex; gap: 12px; justify-content: center; margin-bottom: 15px; flex-shrink: 0; flex-wrap: wrap;">
                <div
                  v-for="cat in inventoryCategories"
                  :key="cat.id"
                  class="filter-btn-large"
                  :class="{ active: selectedCategory === cat.id }"
                  @click="selectedCategory = cat.id"
                >
                  <img src="/assets/pixel_ui/Button_52x14.png" class="filter-btn-bg" :class="{ 'is-active': selectedCategory === cat.id }" />
                  <img v-if="selectedCategory === cat.id" src="/assets/pixel_ui/HighlightButton_60x23.png" class="filter-btn-highlight" />
                  <span class="filter-btn-text">{{ cat.name }}</span>
                </div>
              </div>
              
              <div class="inventory-layout" style="display: flex; gap: 20px; height: calc(100% - 70px); overflow: hidden;">
                <div class="items-grid custom-scrollbar-wrapper">
                  <div v-for="(item, idx) in paddedFilteredInventory" :key="idx" class="equip-slot-wrapper" style="cursor: pointer;" @click="item ? selectItem(item, idx) : null">
                    <div
                      class="pixel-slot"
                      style="transform: scale(1.5); margin: 12px 0; flex-shrink: 0;"
                    >
                      <img src="/assets/pixel_ui/ItemBox_24x24.png" class="slot-bg" />
                      <img v-if="selectedItemIndex === idx" src="/assets/pixel_ui/HighlightSlot_26x26.png" class="slot-highlight" style="width: 26px; height: 26px;" />
                      <template v-if="item">
                        <i v-if="item._iconIsClass" :class="item._iconValue" class="slot-item-icon" :style="item.color ? { color: item.color, fontSize: '16px' } : {fontSize: '16px'}"></i>
                        <span v-else class="slot-item-icon" style="font-size: 16px; font-style: normal;" :style="item.color ? { color: item.color } : {}">{{ item._iconValue }}</span>
                        <div class="item-count-badge" v-if="(item.count || item.数量) > 1" style="transform: scale(0.66); bottom: -15px; right: -15px;">x{{ item.count || item.数量 }}</div>
                      </template>
                    </div>
                    <div v-if="item" class="equip-name-label" :class="{ 'is-selected': selectedItemIndex === idx }" :style="selectedItemIndex !== idx ? { color: item._textColor } : {}" style="max-width: 90px; margin-top: 8px;">{{ item.name || item.名称 }}</div>
                  </div>
                </div>
                <div class="custom-scrollbar" style="margin-right: 10px;">
                  <div class="scrollbar-thumb"></div>
                </div>
              </div>
            </div>

            <!-- ATTRIBUTES TAB -->
            <div v-else-if="currentTab === 'attributes'" class="tab-pane attributes-tab-pane custom-scrollbar-wrapper">
               <div class="attributes-layout">
                 <div class="attribute-portrait-panel custom-scrollbar-wrapper">
                   <div class="pixel-divider-line pixel-divider-line--wide attribute-portrait-divider">
                     <span class="pixel-divider-text">• • • PORTRAIT • • •</span>
                   </div>

                   <div
                     class="attribute-portrait-card"
                     @click="handlePortraitClick"
                     @contextmenu.prevent="handlePortraitMenu"
                     @touchstart="startLongPress"
                     @touchend="endLongPress"
                     @touchcancel="cancelLongPress"
                   >
                     <div class="attribute-portrait-frame">
                       <template v-if="isPortraitGenerating">
                         <img v-if="displayPortraitUrl" :src="displayPortraitUrl" class="attribute-portrait-img is-generating" :class="{ 'is-default-icon': !hasCustomPortrait }" />
                         <i v-else class="fas fa-user attribute-portrait-placeholder is-generating"></i>
                         <div class="portrait-generating-overlay">
                           <div class="gen-spinner">
                             <i class="fas fa-palette fa-bounce"></i>
                           </div>
                           <div class="gen-text">{{ portraitGenStageText }}</div>
                         </div>
                       </template>
                       <template v-else>
                         <img v-if="displayPortraitUrl" :src="displayPortraitUrl" class="attribute-portrait-img" :class="{ 'is-default-icon': !hasCustomPortrait }" />
                         <i v-else class="fas fa-user attribute-portrait-placeholder"></i>
                         <div class="attribute-portrait-hover-overlay">
                           <i class="fas fa-camera"></i>
                         </div>
                       </template>
                     </div>

                     <div class="attribute-portrait-meta">
                       <div class="attribute-portrait-name">{{ characterName }}</div>
                       <div v-if="characterTitle" class="attribute-portrait-title">
                         < {{ characterTitle }} >
                       </div>
                       <div class="attribute-portrait-tags">
                         <span class="attribute-meta-chip">{{ characterLevelLabel }} {{ characterLevelValue }}</span>
                         <span class="attribute-meta-chip">{{ characterAgeLabel }} {{ characterAgeValue }}岁</span>
                         <span class="attribute-meta-chip">
                           <i :class="genderDisplay.icon" :style="{ color: genderDisplay.color }"></i>
                           {{ genderDisplay.label }}
                         </span>
                         <span class="attribute-meta-chip" :style="{ borderColor: rankDisplay.color, color: rankDisplay.color }">
                           <i class="fas fa-medal" style="margin-right: 2px;"></i>
                           {{ characterRankLabel }} {{ adventureRank }}
                         </span>
                       </div>
                       <div class="attribute-portrait-vitals">
                         <template v-if="!isPlayer">
                           <div class="vitals-bar-row">
                             <i class="fas fa-heart vitals-icon" style="color: #ef4444;"></i>
                             <div class="vitals-bar-wrapper">
                               <img src="/assets/pixel_ui/ValueBar_128x16.png" class="vitals-bar-bg" />
                               <div class="vitals-bar-fill-container">
                                 <img src="/assets/pixel_ui/ValueRed_120x8.png" class="vitals-bar-fill" :style="{ clipPath: `inset(0 ${100 - hpPercent}% 0 0)` }" />
                               </div>
                               <div class="vitals-bar-text">{{ currentHP }}/{{ maxHP }}</div>
                             </div>
                           </div>
                           <div class="vitals-bar-row">
                             <i class="fas fa-bolt vitals-icon" style="color: #3b82f6;"></i>
                             <div class="vitals-bar-wrapper">
                               <img src="/assets/pixel_ui/ValueBar_128x16.png" class="vitals-bar-bg" />
                               <div class="vitals-bar-fill-container">
                                 <img src="/assets/pixel_ui/ValueBlue_120x8.png" class="vitals-bar-fill" :style="{ clipPath: `inset(0 ${100 - mpPercent}% 0 0)` }" />
                               </div>
                               <div class="vitals-bar-text">{{ currentMP }}/{{ maxMP }}</div>
                             </div>
                           </div>
                           <div class="attribute-portrait-exp-bar" :title="`${characterExpLabel} ${characterExpValue}/${characterExpCap}`">
                             <i class="fas fa-star attribute-portrait-exp-icon"></i>
                             <div class="attribute-portrait-exp-wrapper">
                               <img src="/assets/pixel_ui/ValueBar_128x16.png" class="attribute-portrait-exp-bg" />
                               <div class="attribute-portrait-exp-fill-container">
                                 <div class="attribute-portrait-exp-fill" :style="{ clipPath: `inset(0 ${100 - characterExpPercent}% 0 0)` }"></div>
                               </div>
                               <div class="attribute-portrait-exp-text">{{ characterExpLabel }} {{ characterExpValue }}/{{ characterExpCap }}</div>
                             </div>
                           </div>
                         </template>
                         <div class="vitals-wealth-row">
                           <div v-if="!isPlayer" class="interaction-item" @click.stop="openInteractionModal" title="开始互动">
                             <img src="/Icons_Essential/v1.2/Icons/Letter.png" alt="互动" class="interaction-icon-image" />
                           </div>
                           <div v-else class="interaction-placeholder"></div>
                           <div class="wealth-item">
                             <img src="/assets/pixel_ui/CoinIcon_16x18.png" class="wealth-icon" />
                             <span>{{ characterGoldValue }}$</span>
                           </div>
                         </div>
                       </div>
                     </div>
                   </div>
                 </div>

                 <div class="attributes-side-panel custom-scrollbar-wrapper">
                   <div class="attributes-panel">
                    <div class="pixel-divider-line pixel-divider-line--wide">
                      <span class="pixel-divider-text">• • • {{ npcAttributesTitle }} • • •</span>
                    </div>
                     <div class="attributes-showcase">
                        <div
                          v-for="(val, key) in displayAttributes"
                          :key="key"
                          class="attribute-chip-card"
                          :style="getAttributeCardStyle(key)"
                        >
                          <div class="attribute-chip-gem">
                            <span>{{ getAttributeBadgeText(key) }}</span>
                          </div>
                          <div class="attribute-chip-meta">
                            <span class="attribute-chip-name">{{ getDisplayAttributeLabel(key) }}</span>
                            <span class="attribute-chip-code">{{ getAttributeCode(key) }}</span>
                          </div>
                          <div class="attribute-chip-value">{{ val }}</div>
                        </div>
                     </div>
                   </div>
                   
                   <div class="info-panel">
                      <div class="pixel-divider-line pixel-divider-line--wide">
                        <span class="pixel-divider-text">• • • {{ npcInfoTitle }} • • •</span>
                      </div>
                     <div class="info-orb-grid">
                       <div
                         class="info-card info-card-race race-info-card"
                         role="button"
                         tabindex="0"
                         @click="openRaceDetail"
                         @keydown.enter.prevent="openRaceDetail"
                         @keydown.space.prevent="openRaceDetail"
                       >
                         <div class="info-card-emblem"><i class="fas fa-dna"></i></div>
                         <div class="info-card-label">{{ characterRaceLabel }}</div>
                         <div class="info-card-value info-card-link">{{ displayRaceName }}</div>
                         <div class="info-card-deco"></div>
                       </div>
                       <div class="info-card info-card-class">
                         <div class="info-card-emblem"><i class="fas fa-id-badge"></i></div>
                         <div class="info-card-label">{{ characterJobLabel }}</div>
                         <div class="info-card-value">{{ characterJobValue }}</div>
                         <div class="info-card-deco"></div>
                       </div>
                       <div class="info-card info-card-status" :style="getInfoCardStyle('status', characterStatus)">
                         <div class="info-card-emblem"><i class="fas fa-heartbeat"></i></div>
                         <div class="info-card-label">{{ characterStatusLabel }}</div>
                         <div class="info-card-value" :class="getStatusClass(characterStatus)">{{ characterStatus }}</div>
                         <div class="info-card-deco"></div>
                       </div>
                       <div class="info-card info-card-favor" :style="getInfoCardStyle('favor', favorValue)">
                         <div class="info-card-emblem"><i class="fas fa-heart"></i></div>
                         <div class="info-card-label">{{ characterFavorLabel }}</div>
                         <div class="info-card-value" :style="{ color: getFavorabilityColor(favorValue) }">{{ favorValue }}</div>
                         <div class="info-card-deco"></div>
                       </div>
                     </div>
                   </div>
                 </div>
               </div>

            </div>

            <!-- TALENTS & SKILLS TAB -->
            <div v-else-if="currentTab === 'talents'" class="tab-pane talents-tab-pane custom-scrollbar-wrapper">
              <div class="pixel-divider-line" style="margin-bottom: 10px; flex-shrink: 0;">
                <span class="pixel-divider-text">• • • SKILL TREE • • •</span>
              </div>
              
              <div class="ts-book-container">
                <!-- Left Page: Skill Tree -->
                <div class="ts-list-pane skill-tree-scroll-area custom-scrollbar-wrapper">
                  <div v-if="skillTreeLevels.length > 0" class="skill-tree-canvas">
                    <div v-for="(level, lIndex) in skillTreeLevels" :key="'level-'+lIndex" class="skill-tree-level">
                      <div
                        v-for="(item, iIndex) in level"
                        :key="'node-'+lIndex+'-'+iIndex"
                        class="skill-tree-node"
                        :class="{ 'active': selectedTSItem === item }"
                        @click="selectTSItem(item, item._type)"
                      >
                        <div class="skill-node-icon-wrapper">
                          <img :src="getPlayerDetailSkillIcon(item._name)" class="skill-node-icon" />
                        </div>
                        <div class="skill-node-name">{{ item._name }}</div>
                      </div>
                    </div>
                  </div>
                  <div v-else class="ts-empty">
                    暂无天赋或技能
                  </div>
                </div>
                
                <!-- Right Page: Details -->
                <div class="ts-detail-pane">
                  <div v-if="selectedTSItem" class="ts-detail-content">
                    <div class="ts-detail-header">
                      <div class="ts-detail-visual-icon">
                        <img :src="getPlayerDetailSkillIcon(selectedTSItem.天赋名称 || selectedTSItem.技能名称)" style="width: 48px; height: 48px; object-fit: contain;" />
                      </div>
                      <div class="ts-detail-header-info">
                        <div class="ts-detail-title">{{ selectedTSItem.天赋名称 || selectedTSItem.技能名称 }}</div>
                        <div class="ts-detail-tags">
                          <div class="ts-detail-badge" v-if="selectedTSItemType === 'talent'" :class="getTalentQualityClass(selectedTSItem)">
                            {{ selectedTSItem.天赋品质 || '普通' }}
                          </div>
                          <div class="ts-detail-badge" v-if="selectedTSItemType === 'skill'">
                            Lv.{{ selectedTSItem.技能等级 || 1 }}
                          </div>
                          <div class="ts-stat" v-if="selectedTSItemType === 'skill'"><i class="fas fa-chart-line"></i> 熟练度 {{ formatSkillProficiency(selectedTSItem.技能熟练度) }}</div>
                          <div class="ts-stat" v-if="selectedTSItemType === 'skill' && selectedTSItem.技能类型"><i class="fas fa-tag"></i> {{ selectedTSItem.技能类型 || '主动' }}</div>
                          <div class="ts-stat" v-if="selectedTSItemType === 'skill' && selectedTSItem.吟唱时间"><i class="fas fa-hourglass-half"></i> {{ selectedTSItem.吟唱时间 || '即时' }}</div>
                        </div>
                      </div>
                    </div>
                    
                    <div class="ts-desc-box custom-scrollbar-wrapper">
                      <div class="ts-desc-bg-icon">
                        <img :src="getPlayerDetailSkillIcon(selectedTSItem.天赋名称 || selectedTSItem.技能名称)" style="width: 120px; height: 120px; object-fit: contain; opacity: 0.1;" />
                      </div>
                      <div class="ts-detail-desc-card" style="position: relative; z-index: 1;">
                        <div class="ts-detail-desc-title"><i class="fas fa-quote-left"></i> 描述 DESCRIPTION</div>
                        <div class="ts-detail-desc">
                          {{ selectedTSItem.天赋描述 || selectedTSItem.技能描述 || '暂无详细描述...' }}
                        </div>
                      </div>

                      <div class="ts-detail-bottom-panels" style="position: relative; z-index: 1; margin-top: auto; padding-top: 10px;">
                        <div v-if="selectedTSItemType === 'skill'" class="ts-proficiency-panel">
                          <div class="ts-proficiency-header">
                            <span>熟练度 PROFICIENCY</span>
                            <strong>{{ formatSkillProficiency(selectedTSItem.技能熟练度) }}</strong>
                          </div>
                          <div class="ts-proficiency-track">
                            <div class="ts-proficiency-fill" :style="{ width: `${getSkillProficiencyPercent(selectedTSItem.技能熟练度)}%` }"></div>
                          </div>
                        </div>
                        
                        <div class="ts-detail-effect" v-if="selectedTSItem.天赋效果 || selectedTSItem.技能效果">
                          <span class="ts-effect-label">EFFECT</span>
                          <div class="ts-effect-text">{{ selectedTSItem.天赋效果 || selectedTSItem.技能效果 }}</div>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div v-else class="ts-empty-detail">
                    <i class="fas fa-hand-pointer" style="font-size: 32px; margin-bottom: 10px; opacity: 0.5;"></i>
                    <div>请选择左侧列表中的项目<br>查看详细信息</div>
                  </div>
                </div>
              </div>
            </div>

            <!-- SECRETS TAB -->
            <div v-else-if="currentTab === 'secrets'" class="tab-pane custom-scrollbar-wrapper" style="overflow-x: hidden;">
              <div class="pixel-divider-line" style="margin-bottom: 15px;">
                <span class="pixel-divider-text">• • • SECRETS & LORE • • •</span>
              </div>
              
              <div class="secrets-content-wrapper">
                
                <!-- 基础档案档案卡 -->
                <div class="lore-dossier-card">
                  <div class="dossier-pin"></div>
                  <div class="dossier-header">
                    <i class="fas fa-id-card-clip"></i> {{ npcBaseProfileTitle }} (Basic Profile)
                  </div>
                  <div class="dossier-grid">
                    <div class="dossier-item">
                      <div class="dossier-label">姓名 Name</div>
                      <div class="dossier-value">{{ characterName }}</div>
                    </div>
                    <div class="dossier-item">
                      <div class="dossier-label">{{ characterRaceLabel }} Race</div>
                      <div class="dossier-value">{{ displayRaceName }}</div>
                    </div>
                    <div class="dossier-item">
                      <div class="dossier-label">{{ characterAgeLabel }} Age</div>
                      <div class="dossier-value">{{ characterAgeValue }}</div>
                    </div>
                    <div class="dossier-item">
                      <div class="dossier-label">{{ characterJobLabel }} Class</div>
                      <div class="dossier-value">{{ characterJobValue }}</div>
                    </div>
                    <div class="dossier-item">
                      <div class="dossier-label">{{ characterCategoryLabel }} Presence</div>
                      <div class="dossier-value">{{ displayCharacterCategory }}</div>
                    </div>
                    <div class="dossier-item">
                      <div class="dossier-label">{{ characterRankLabel }} Rank</div>
                      <div class="dossier-value">{{ adventureRank }}</div>
                    </div>
                    <div class="dossier-item dossier-item-full">
                      <div class="dossier-label">{{ characterLocationLabel }} Location</div>
                      <div class="dossier-value">{{ displayLocationText }}</div>
                    </div>
                  </div>
                </div>

                <!-- 外观与穿着 -->
                <div class="lore-section-flex">
                  <div class="lore-ribbon-card">
                    <div class="ribbon-title"><i class="fas fa-eye"></i> 外貌 Appearance</div>
                    <div class="ribbon-content custom-scrollbar-wrapper">
                      {{ characterAppearance }}
                    </div>
                    <div class="card-deco-corner tl"></div>
                    <div class="card-deco-corner br"></div>
                  </div>

                  <div class="lore-ribbon-card">
                    <div class="ribbon-title"><i class="fas fa-tshirt"></i> 穿着 Clothing</div>
                    <div class="ribbon-content custom-scrollbar-wrapper">
                      {{ characterClothing }}
                    </div>
                    <div class="card-deco-corner tl"></div>
                    <div class="card-deco-corner br"></div>
                  </div>
                </div>

                <!-- 动机与目标 (如果存在) -->
                <div class="lore-objective-board" v-if="characterCurrentAction || characterShortTermGoal || characterLongTermGoal">
                  <div class="board-title">
                    <i class="fas fa-bullseye"></i> 行为动机 (Motives & Actions)
                  </div>
                  <div class="objective-list">
                    <div class="objective-item" v-if="characterCurrentAction">
                      <div class="obj-label"><i class="fas fa-running"></i> 当前行动</div>
                      <div class="obj-value">{{ characterCurrentAction }}</div>
                    </div>
                    <div class="objective-item" v-if="characterShortTermGoal">
                      <div class="obj-label"><i class="fas fa-flag"></i> 短期目标</div>
                      <div class="obj-value">{{ characterShortTermGoal }}</div>
                    </div>
                    <div class="objective-item" v-if="characterLongTermGoal">
                      <div class="obj-label"><i class="fas fa-crown"></i> 长期目标</div>
                      <div class="obj-value">{{ characterLongTermGoal }}</div>
                    </div>
                  </div>
                </div>

                <!-- 性格与背景 -->
                <div class="lore-scroll-card">
                  <div class="scroll-top"></div>
                  <div class="scroll-body">
                     <div class="scroll-title"><i class="fas fa-theater-masks"></i> 性格 Personality</div>
                     <div class="scroll-text">{{ characterPersonality }}</div>
                     
                     <div class="scroll-divider">
                       <i class="fas fa-feather-alt"></i>
                     </div>
                     
                     <div class="scroll-title"><i class="fas fa-book-open"></i> 背景 Background</div>
                     <div class="scroll-text">{{ characterBackground }}</div>
                     
                     <!-- 私密记录（包含性经验） -->
                     <template v-if="displaySecretRecord || displaySexualExperience">
                       <div class="scroll-divider" style="color: #ef4444;">
                         <i class="fas fa-lock"></i>
                       </div>
                       <div class="scroll-title secret-title"><i class="fas fa-mask"></i> 私密记录 Secret Records</div>
                       <div class="secret-record-list">
                         <div v-if="displaySecretRecord" class="secret-record-item">
                           <div class="secret-record-label"><i class="fas fa-key"></i> 隐藏记录</div>
                           <div class="secret-text">{{ displaySecretRecord }}</div>
                         </div>
                         <div v-if="displaySexualExperience" class="secret-record-item">
                           <div class="secret-record-label"><i class="fas fa-heart"></i> 性经验</div>
                           <div class="secret-text">{{ displaySexualExperience }}</div>
                         </div>
                       </div>
                     </template>
                  </div>
                  <div class="scroll-bottom"></div>
                </div>

                <!-- 人物事迹（合上的卷轴） -->
                <div class="closed-scroll-wrapper" @click="openDeedsModal">
                  <div class="closed-scroll-knob left"></div>
                  <div class="closed-scroll-body">
                    <i class="fas fa-scroll"></i>
                    <span>人物事迹 Character Deeds</span>
                  </div>
                  <div class="closed-scroll-knob right"></div>
                  <div class="closed-scroll-ribbon"></div>
                </div>

              </div>
            </div>

            <!-- SETTINGS TAB -->
            <div v-else-if="currentTab === 'settings'" class="tab-pane custom-scrollbar-wrapper" style="overflow-x: hidden;">
              <div class="pixel-divider-line" style="margin-bottom: 15px;">
                <span class="pixel-divider-text">• • • SETTINGS • • •</span>
              </div>
              
              <div class="settings-content-wrapper">
                 <div class="settings-card">
                   <div class="settings-title"><i class="fas fa-user-tag"></i> 登场状态 (Presence Status)</div>
                   <div class="settings-desc">设置该人物在当前剧情中的活跃状态，这会影响AI在生成剧情时是否倾向于让该人物参与。</div>
                   <div class="status-options">
                     <div class="status-option" :class="{ active: characterCategory === '在场' }" @click="setCharacterCategory('在场')">
                       <img src="/Icons_Essential/v1.2/Icons/Team.png" class="status-icon" />
                       <div class="option-info">
                         <div class="option-name">在场 (Present)</div>
                         <div class="option-desc">活跃在当前剧情中</div>
                       </div>
                     </div>
                     <div class="status-option" :class="{ active: characterCategory === '离场' }" @click="setCharacterCategory('离场')">
                       <img src="/Icons_Essential/v1.2/Icons/Exit.png" class="status-icon" />
                       <div class="option-info">
                         <div class="option-name">离场 (Absent)</div>
                         <div class="option-desc">暂时离开或不参与当前剧情</div>
                       </div>
                     </div>
                     <div class="status-option" :class="{ active: characterCategory === '重点' }" @click="setCharacterCategory('重点')">
                       <img src="/Icons_Essential/v1.2/Icons/Flower.png" class="status-icon" />
                       <div class="option-info">
                         <div class="option-name">重点 (Key)</div>
                         <div class="option-desc">核心关键人物，需要AI高度关注</div>
                       </div>
                     </div>
                   </div>
                 </div>

                 <div v-if="!isPlayer" class="settings-card">
                   <div class="settings-title"><i class="fas fa-book-open"></i> 提取世界书 (World Book Extract)</div>
                   <div class="settings-desc">
                     把当前人物的全部变量整理成一个关键词世界书条目。生成后的条目会强制包含“姓名 / 种族 / 人物书专用”三个关键词，并在周围人物列表已存在同名角色时自动停止注入。
                   </div>

                   <div class="extract-info-board" style="display: flex; justify-content: space-around; background: rgba(255, 255, 255, 0.4); border-radius: 8px; padding: 16px 10px; margin-bottom: 20px; border: 1px solid rgba(140, 115, 86, 0.15); box-shadow: inset 0 2px 4px rgba(255,255,255,0.5);">
                     <div style="text-align: center; display: flex; flex-direction: column; align-items: center; gap: 8px; flex: 1;">
                       <img src="/Icons_Essential/v1.2/Icons/Letter.png" style="width: 32px; height: 32px; opacity: 0.85; filter: drop-shadow(0 2px 2px rgba(0,0,0,0.1));" />
                       <div style="font-size: 12px; color: #8c7356; font-weight: bold;">姓名</div>
                       <div style="font-size: 16px; color: #4e342e; font-family: 'Noto Serif SC', serif; font-weight: bold;">{{ characterName }}</div>
                     </div>
                     <div style="width: 1px; background: rgba(140, 115, 86, 0.2); margin: 0 5px;"></div>
                     <div style="text-align: center; display: flex; flex-direction: column; align-items: center; gap: 8px; flex: 1;">
                       <img src="/Icons_Essential/v1.2/Icons/CatHead.png" style="width: 32px; height: 32px; opacity: 0.85; filter: drop-shadow(0 2px 2px rgba(0,0,0,0.1));" />
                       <div style="font-size: 12px; color: #8c7356; font-weight: bold;">种族</div>
                       <div style="font-size: 16px; color: #4e342e; font-family: 'Noto Serif SC', serif; font-weight: bold;">{{ displayRaceName }}</div>
                     </div>
                     <div style="width: 1px; background: rgba(140, 115, 86, 0.2); margin: 0 5px;"></div>
                     <div style="text-align: center; display: flex; flex-direction: column; align-items: center; gap: 8px; flex: 1;">
                       <img src="/Icons_Essential/v1.2/Icons/Info.png" style="width: 32px; height: 32px; opacity: 0.85; filter: drop-shadow(0 2px 2px rgba(0,0,0,0.1));" />
                       <div style="font-size: 12px; color: #8c7356; font-weight: bold;">状态</div>
                       <div style="font-size: 16px; color: #4e342e; font-family: 'Noto Serif SC', serif; font-weight: bold;">{{ displayCharacterCategory }}</div>
                     </div>
                   </div>

                   <div
                     class="status-option"
                     :class="{ disabled: !canExtractCharacterWorldBook }"
                     @click="canExtractCharacterWorldBook && handleCharacterWorldBookActionClick()"
                     :style="{ opacity: canExtractCharacterWorldBook ? 1 : 0.6, cursor: canExtractCharacterWorldBook ? 'pointer' : 'not-allowed' }"
                   >
                     <img src="/Icons_Essential/v1.2/Icons/Book.png" class="status-icon" />
                     <div class="option-info">
                       <div class="option-name">提取到世界书</div>
                       <div class="option-desc">选择目标世界书，把当前 NPC 变量整理为专用世界书条目</div>
                       <div class="option-desc" style="color: #8c7356; font-weight: 700; margin-top: 4px;">支持本地模板与 API 整理</div>
                     </div>
                     <i class="fas fa-chevron-right" style="margin-left: auto; color: #8c7356; transition: transform 0.2s ease;"></i>
                   </div>
                 </div>
              </div>
            </div>

          </div>

        </div>
      </div>
      
      <!-- Item Detail Modal (Dark Theme from Image) -->
      <Transition name="fade">
        <div v-if="showItemModal && selectedItem" class="item-artifact-modal" @click.self="closeItemDetail">
          <div class="artifact-scene" @click.stop>
            <!-- 背景光效 -->
            <div class="artifact-glow" :style="getItemGlowStyle(selectedItem)"></div>
            
            <!-- 左侧操作按钮 - 装备按钮 (仅玩家可装备物品显示) -->
            <div class="side-action-bubble left" v-if="isPlayer">
              <button v-if="selectedItemSlot" class="bubble-btn unequip-bubble" @click.stop="handleUnequipFromModal">
                <i class="fas fa-arrow-down"></i>
                <span>拆卸</span>
              </button>
              <button v-else-if="currentTab === 'inventory'" class="bubble-btn equip-bubble" @click.stop="handleEquipFromModal">
                <i class="fas fa-hand-holding"></i>
                <span>装备</span>
              </button>
            </div>

            <!-- 左侧数据线与信息 -->
            <div class="data-lines left">
              <div class="line-group top">
                <span class="line-label">TYPE</span>
                <span class="line-value">{{ selectedItem.type || selectedItem.类型 || '道具' }}</span>
                <div class="line-deco"></div>
              </div>
              <div class="line-group bottom">
                <span class="line-label">QUALITY</span>
                <span class="line-value" :class="getItemQualityClass(selectedItem)" :style="getDarkItemColor(selectedItem) ? { color: getDarkItemColor(selectedItem) } : {}">{{ selectedItem.quality || selectedItem.品质 || '普通' }}</span>
                <div class="line-deco"></div>
              </div>
            </div>

            <!-- 中心物品展示核心 -->
            <div class="artifact-core">
              <div class="core-frame" :class="getItemQualityClass(selectedItem)" :style="getDarkItemColor(selectedItem) ? { borderColor: getDarkItemColor(selectedItem) } : {}">
                <div class="item-visual">
                  <i
                    v-if="isIconClass(selectedItem.icon || selectedItem.图标)"
                    :class="selectedItem.icon || selectedItem.图标 || 'fas fa-box'"
                  ></i>
                  <span v-else class="emoji-icon">{{ selectedItem.icon || selectedItem.图标 }}</span>
                </div>
                <div class="item-count-badge" v-if="(selectedItem.count || selectedItem.数量) > 1">x{{ selectedItem.count || selectedItem.数量 }}</div>
              </div>
              <h2 class="artifact-name" :class="[getItemQualityClass(selectedItem), { 'long-name': isLongItemName(selectedItem) }]" :style="getDarkItemColor(selectedItem) ? { color: getDarkItemColor(selectedItem) } : {}">{{ selectedItem.name || selectedItem.名称 || '未知物品' }}</h2>
            </div>

            <!-- 右侧数据线与信息 -->
            <div class="data-lines right">
              <div class="line-group mid">
                <div class="line-deco"></div>
                <span class="line-label">COUNT</span>
                <span class="line-value">{{ selectedItem.count || selectedItem.数量 || 1 }}</span>
              </div>
            </div>

            <!-- 底部描述 -->
            <div class="artifact-desc-panel">
              <div class="desc-text">{{ selectedItem.description || selectedItem.描述 || selectedItem.desc || '暂无详细描述...' }}</div>
              <div class="item-effect-display" v-if="selectedItem.effect || selectedItem.效果">
                <span class="effect-label">EFFECT</span>
                <span class="effect-value">{{ selectedItem.effect || selectedItem.效果 }}</span>
              </div>
            </div>
          </div>
        </div>
      </Transition>

      <!-- Deeds Modal · Persona 5 inspired (red/black + rounded) -->
      <Transition name="fade">
        <div v-if="showDeedsModal" class="pixel-modal-overlay deeds-overlay" @click.self="closeDeedsModal" style="z-index: 3100;">
          <div class="deeds-card" @click.stop>
            <!-- 背景装饰层 -->
            <div class="deeds-bg-streak streak-a"></div>
            <div class="deeds-bg-streak streak-b"></div>
            <div class="deeds-bg-dots"></div>
            <div class="deeds-bg-corner-tl"></div>
            <div class="deeds-bg-corner-br"></div>

            <!-- 头部 -->
            <div class="deeds-header">
              <div class="deeds-header-left">
                <div class="deeds-mark-circle">
                  <i class="fas fa-book-open"></i>
                </div>
                <div class="deeds-mark-meta">
                  <div class="deeds-mark-tag">MEMORY ARCHIVE</div>
                  <div class="deeds-mark-sub">記録 · No.{{ String(displayCharacterDeeds.length).padStart(2, '0') }}</div>
                </div>
              </div>

              <div class="deeds-header-titles">
                <div class="deeds-title-en">CHARACTER<br/>DEEDS</div>
                <div class="deeds-title-cn">人物事迹</div>
              </div>

              <div class="deeds-header-actions">
                <button
                  class="deeds-merge-btn"
                  :disabled="displayCharacterDeeds.length < 2 || isMergingDeeds"
                  @click="openMergeDeedsModal"
                >
                  <i class="fas" :class="isMergingDeeds ? 'fa-spinner fa-spin' : 'fa-object-group'"></i>
                  <span>{{ isMergingDeeds ? 'MERGING...' : 'MERGE' }}</span>
                </button>
                <button class="deeds-close-btn" @click="closeDeedsModal" title="关闭">
                  <i class="fas fa-times"></i>
                </button>
              </div>
            </div>

            <!-- 分隔印章 -->
            <div class="deeds-divider">
              <div class="deeds-divider-bar"></div>
              <div class="deeds-divider-stamp">
                <span>RECORDS</span>
                <span class="dot">●</span>
                <span>記録一覧</span>
              </div>
              <div class="deeds-divider-bar"></div>
            </div>

            <!-- 内容滚动区 -->
            <div class="deeds-body custom-scrollbar-wrapper">
              <div v-if="displayCharacterDeeds.length === 0" class="deeds-empty">
                <div class="deeds-empty-stamp">
                  <span class="big">NO</span>
                  <span class="small">RECORDS</span>
                </div>
                <div class="deeds-empty-text">这位角色尚未留下任何记录…<br/>等待新的事迹被书写。</div>
              </div>

              <div v-else class="deeds-zigzag">
                <div
                  v-for="(deed, index) in displayCharacterDeeds"
                  :key="`deed-${index}`"
                  class="deeds-event"
                  :class="{ alt: index % 2 === 1 }"
                >
                  <!-- 多角形红色编号徽章 -->
                  <div class="deeds-stamp">
                    <div class="deeds-stamp-shadow"></div>
                    <div class="deeds-stamp-body">
                      <div class="deeds-stamp-num">{{ String(index + 1).padStart(2, '0') }}</div>
                      <div class="deeds-stamp-label">No.</div>
                    </div>
                    <div class="deeds-stamp-spark"></div>
                  </div>

                  <!-- 事迹卡 -->
                  <div class="deeds-paper-wrap">
                    <div class="deeds-paper-shadow"></div>
                    <div class="deeds-paper">
                      <div class="deeds-paper-ribbon">
                        <span>MEMORY</span>
                        <span class="num">{{ String(index + 1).padStart(2, '0') }}</span>
                      </div>
                      <div class="deeds-paper-actions">
                        <button
                          class="deeds-icon-btn edit"
                          title="编辑这条事迹"
                          @click.stop="editDeed(index)"
                        >
                          <i class="fas fa-pen"></i>
                        </button>
                        <button
                          class="deeds-icon-btn delete"
                          title="删除这条事迹"
                          @click.stop="deleteDeed(index)"
                        >
                          <i class="fas fa-trash-alt"></i>
                        </button>
                      </div>
                      <div class="deeds-paper-text">{{ deed }}</div>
                      <div class="deeds-paper-corner-stamp">REC</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </Transition>

      <Transition name="fade">
        <div v-if="showMergeDeedsModal" class="pixel-modal-overlay" @click.self="closeMergeDeedsModal" style="z-index: 3120;">
          <div class="merge-deeds-modal" @click.stop>
            <div class="merge-deeds-modal-header">
              <h3><i class="fas fa-object-group"></i> 合并总结事迹</h3>
              <button class="portrait-btn-close merge-deeds-close-btn" @click="closeMergeDeedsModal">
                <i class="fas fa-times"></i>
              </button>
            </div>
            <p class="merge-deeds-modal-desc">请选择要合并的首个事迹与尾个事迹，确认后会打开提示词编辑弹窗。</p>

            <div class="merge-deeds-range-row">
              <div class="merge-deeds-selector">
                <label>首个事迹</label>
                <select v-model.number="mergeDeedsStart" class="merge-deeds-select">
                  <option
                    v-for="index in mergeableDeedOptions"
                    :key="`merge-start-${index}`"
                    :value="index"
                  >
                    事迹 {{ index }}
                  </option>
                </select>
              </div>
              <div class="merge-deeds-range-arrow"><i class="fas fa-arrow-right"></i></div>
              <div class="merge-deeds-selector">
                <label>尾个事迹</label>
                <select v-model.number="mergeDeedsEnd" class="merge-deeds-select">
                  <option
                    v-for="index in mergeableDeedOptions"
                    :key="`merge-end-${index}`"
                    :value="index"
                  >
                    事迹 {{ index }}
                  </option>
                </select>
              </div>
            </div>

            <div v-if="mergeDeedsError" class="merge-deeds-error">
              <i class="fas fa-exclamation-circle"></i>
              <span>{{ mergeDeedsError }}</span>
            </div>

            <div class="merge-deeds-actions">
              <button class="merge-deeds-btn cancel" @click="closeMergeDeedsModal">取消</button>
              <button
                class="merge-deeds-btn confirm"
                :disabled="!!mergeDeedsError || isMergingDeeds"
                @click="confirmMergeDeedsRange"
              >
                <i class="fas fa-wand-magic-sparkles"></i>
                <span>下一步</span>
              </button>
            </div>
          </div>
        </div>
      </Transition>

      <!-- Race Detail Modal -->
      <Transition name="fade">
        <div v-if="showRaceModal" class="race-sphere-modal" @click="showRaceModal = false">
          <div class="sphere-scene" @click.stop>
            <div class="core-sphere">
              <div class="inner-light"></div>
              <div class="race-title-group">
                <span class="label-tiny">RACE</span>
                <h2 class="race-title-text">{{ displayRaceName }}</h2>
              </div>
            </div>

            <div class="orbit-ring">
              <div
                v-for="(trait, index) in raceTraits"
                :key="`${getTraitLabel(trait)}-${index}`"
                class="satellite-node"
                :class="getTraitClass(trait)"
                :style="getSatelliteStyle(index, raceTraits.length)"
              >
                <div class="satellite-stabilizer">
                  <div class="satellite-body">
                    <i :class="getTraitIcon(trait)"></i>
                    <span class="satellite-label">{{ getTraitLabel(trait) }}</span>
                  </div>
                </div>
              </div>
            </div>

            <div class="sphere-info-panel" v-if="displayRaceDescription || displayRaceEffect">
              <div class="info-content">
                <p v-if="displayRaceDescription" class="race-desc">{{ displayRaceDescription }}</p>
                <div v-if="displayRaceEffect" class="race-effect">
                  <span class="effect-label">EFFECT</span>
                  <span>{{ displayRaceEffect }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </Transition>

      <!-- Portrait Menu Modal -->
      <div v-if="showUploadMenu" class="pixel-item-modal portrait-action-modal" @click.self="showUploadMenu = false">
        <div class="pixel-item-panel portrait-action-panel">
          <div class="portrait-panel-deco-top"></div>
          <div class="portrait-panel-header">
            <span class="portrait-panel-title"><i class="fas fa-palette"></i> 更换形象</span>
            <button class="portrait-btn-close" @click="showUploadMenu = false"><i class="fas fa-times"></i></button>
          </div>
          <div class="portrait-action-body">
             <button class="portrait-action-btn btn-local" @click="triggerFileUpload">
                <i class="fas fa-upload"></i>
                <div class="btn-text">
                  <div class="btn-main-text">上传本地图片</div>
                  <div class="btn-sub-text">从设备中选择一张图片</div>
                </div>
             </button>
             
             <button class="portrait-action-btn btn-url" @click="triggerUrlInput">
                <i class="fas fa-link"></i>
                <div class="btn-text">
                  <div class="btn-main-text">输入图片链接</div>
                  <div class="btn-sub-text">通过网络URL获取图片</div>
                </div>
             </button>
             
             <div class="portrait-divider"><span>OR</span></div>
             
             <button class="portrait-action-btn btn-ai" :class="{'is-generating': isPortraitGenerating}" @click="triggerAiPortrait" :disabled="isPortraitGenerating">
                <div class="ai-glow-bg"></div>
                <i class="fas fa-magic" v-if="!isPortraitGenerating"></i>
                <i class="fas fa-spinner fa-spin" v-else></i>
                <div class="btn-text">
                  <div class="btn-main-text" v-if="isPortraitGenerating">{{ portraitGenStageText }}</div>
                  <div class="btn-main-text" v-else>AI 生成画像</div>
                  <div class="btn-sub-text" v-if="!isPortraitGenerating">消耗算力，根据设定重绘</div>
                </div>
             </button>
             
             <button class="portrait-action-btn btn-danger" @click="removePortrait" v-if="character.portraitUrl">
                <i class="fas fa-trash-alt"></i>
                <div class="btn-text">
                  <div class="btn-main-text">清除当前画像</div>
                </div>
             </button>
          </div>
          <div class="portrait-panel-deco-bottom"></div>
        </div>
      </div>
      <input type="file" ref="fileInput" @change="handleFileChange" accept="image/*" style="display: none" />

      <NpcInteractionModal
        ref="interactionModalRef"
        :visible="showInteractionModal"
        :character="character"
        :sending="interactionRequestPending"
        :initial-interaction-id="initialInteractionId"
        @close="handleInteractionModalClose"
        @open-settings="handleOpenInteractionSettings"
        @send="handleInteractionSend"
        @update-entry="handleInteractionUpdateEntry"
        @resend-entry="handleInteractionResend"
        @delete-entry="handleInteractionDeleteEntry"
      />

      <Transition name="fade">
        <div
          v-if="showWorldBookExtractModal"
          class="pixel-modal-overlay"
          @click.self="closeCharacterWorldBookExtractModal"
          style="z-index: 3125;"
        >
          <div class="worldbook-extract-modal" @click.stop>
            <div class="worldbook-extract-modal-surface">
              <div class="merge-deeds-modal-header">
                <h3><i class="fas fa-book-open"></i> 提取世界书</h3>
                <button class="portrait-btn-close merge-deeds-close-btn" @click="closeCharacterWorldBookExtractModal">
                  <i class="fas fa-times"></i>
                </button>
              </div>

              <p class="merge-deeds-modal-desc">
                该功能会把当前人物整理成一个关键词世界书条目。确认写入时会自动补上“{{ characterName }} / {{ displayRaceName }} / 人物书专用”三个强制关键词。
              </p>

              <div class="worldbook-extract-form">
                <div class="worldbook-extract-field" style="background: rgba(140, 115, 86, 0.05); padding: 16px; border-radius: 2px; border: 1px solid rgba(166, 138, 100, 0.3);">
                  <label><i class="fas fa-book"></i> 目标世界书</label>
                  <select v-model="worldBookExtractTargetPackId" class="custom-wb-select" style="margin-top: 4px;">
                    <option value="" disabled>请选择目标世界书</option>
                    <option
                      v-for="pack in worldBookExtractPacks"
                      :key="pack.id"
                      :value="pack.id"
                    >
                      {{ pack.name || '未命名世界书' }}（{{ Array.isArray(pack.entries) ? pack.entries.length : 0 }} 条）
                    </option>
                  </select>
                  <div class="worldbook-extract-hint" style="margin-top: 8px;"><i class="fas fa-info-circle"></i> 条目会直接写入所选世界书，不会覆盖其他世界书中的同名条目。</div>
                </div>

                <label class="worldbook-extract-checkbox" style="margin: 8px 0;">
                  <input v-model="worldBookExtractUseApi" type="checkbox" />
                  <span>启用 API 智能提炼 (自动总结长文本背景)</span>
                </label>

                <div v-if="worldBookExtractUseApi" class="worldbook-extract-field">
                  <label><i class="fas fa-server"></i> API 预设</label>
                  <select v-model="worldBookExtractApiPresetId" class="merge-deeds-select custom-wb-select">
                    <option value="">跟随主 API</option>
                    <option
                      v-for="preset in apiPresetOptions"
                      :key="preset.id"
                      :value="preset.id"
                    >
                      {{ preset.name }}
                    </option>
                  </select>
                </div>

                <div v-if="worldBookExtractUseApi" class="worldbook-extract-field">
                  <div class="worldbook-extract-field-header">
                    <label><i class="fas fa-pen-nib"></i> 整理提示词</label>
                    <button
                      type="button"
                      class="worldbook-extract-icon-btn"
                      title="恢复默认提示词"
                      aria-label="恢复默认提示词"
                      @click="resetCharacterWorldBookExtractPrompt"
                    >
                      <i class="fas fa-rotate-left"></i>
                    </button>
                  </div>
                  <textarea
                    v-model="worldBookExtractPrompt"
                    class="worldbook-extract-textarea"
                    rows="11"
                    placeholder="请输入整理提示词"
                  ></textarea>
                </div>

                <div class="worldbook-extract-field">
                  <div class="worldbook-extract-preview-header">
                    <label><i class="fas fa-tags"></i> 关键词预览</label>
                    <button
                      class="worldbook-extract-generate-btn"
                      :disabled="isGeneratingWorldBookExtractPreview"
                      @click="generateCharacterWorldBookPreview"
                    >
                      <i
                        class="fas"
                        :class="isGeneratingWorldBookExtractPreview ? 'fa-spinner fa-spin' : 'fa-wand-magic-sparkles'"
                      ></i>
                      <span>{{ isGeneratingWorldBookExtractPreview ? '整理中...' : (worldBookExtractUseApi ? '调用 API 整理预览' : '生成本地预览') }}</span>
                    </button>
                  </div>
                  <textarea
                    v-model="worldBookExtractKeywordText"
                    class="worldbook-extract-textarea"
                    rows="4"
                    placeholder="每行一个关键词"
                  ></textarea>
                </div>

                <div class="worldbook-extract-field">
                  <div class="worldbook-extract-field-header">
                    <label><i class="fas fa-file-lines"></i> 条目正文预览</label>
                    <span
                      v-if="worldBookExtractResultSource"
                      class="worldbook-extract-result-badge"
                    >
                      {{ worldBookExtractResultSource }}
                    </span>
                  </div>
                  <textarea
                    ref="worldBookExtractContentRef"
                    v-model="worldBookExtractContent"
                    class="worldbook-extract-textarea worldbook-extract-content"
                    rows="14"
                    placeholder="这里会显示最终写入世界书的条目正文"
                  ></textarea>
                  <div v-if="worldBookExtractResultSource" class="worldbook-extract-hint">
                    <i class="fas fa-circle-info"></i>
                    <span>本次整理结果已更新到这里，可以直接确认写入世界书。</span>
                  </div>
                </div>

                <div class="worldbook-extract-field">
                  <label><i class="fas fa-database"></i> 完整 TOON 变量</label>
                  <textarea
                    :value="worldBookExtractToon"
                    class="worldbook-extract-textarea worldbook-extract-toon"
                    rows="10"
                    readonly
                  ></textarea>
                </div>

                <div v-if="worldBookExtractError" class="merge-deeds-error">
                  <i class="fas fa-exclamation-circle"></i>
                  <span>{{ worldBookExtractError }}</span>
                </div>

                <div v-if="worldBookExtractPacks.length === 0" class="worldbook-extract-empty">
                  当前还没有世界书。请先前往世界书设置创建或导入世界书，再回来执行提取。
                </div>
              </div>

              <div class="worldbook-extract-actions">
                <button class="worldbook-extract-action-btn cancel" @click="closeCharacterWorldBookExtractModal">取消</button>
                <button
                  class="worldbook-extract-action-btn confirm"
                  :disabled="!canConfirmCharacterWorldBookExtract"
                  @click="confirmCharacterWorldBookExtract"
                >
                  <i class="fas fa-book-open"></i>
                  <span>写入世界书</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </Transition>
      
      <!-- Full Portrait Modal -->
      <Transition name="fade">
        <div v-if="showFullPortrait" class="pixel-modal-overlay full-portrait-overlay" @click="showFullPortrait = false">
          <div class="full-portrait-container" @click.stop>
            <div class="full-portrait-close-btn" @click="showFullPortrait = false">
              <i class="fas fa-times"></i>
            </div>
            <img :src="displayPortraitUrl" class="full-portrait-img" />
          </div>
        </div>
      </Transition>

    </div>
  </Transition>
</template>

<script setup>


import { ref, computed, nextTick, watch, onUnmounted } from 'vue'
import { soundManager } from '../utils/sound'
import { useAppStore } from '../stores/appStore'
import { useVariableSystem } from '../composables/useVariableSystem'
import { useDialog } from '../composables/useDialog'
import { useNotification } from '../composables/useNotification'
import { useApi } from '../composables/useApi'
import { useCharacterPortrait } from '../composables/useCharacterPortrait'
import { useStoryImage } from '../composables/useStoryImage'
import { getPlayerDetailSkillIcon } from '../utils/player-detail-skill-icons'
import NpcInteractionModal from './NpcInteractionModal.vue'
import {
  generateInteractionId,
  normalizeInteractionSystemConfig,
  pruneNpcInteractionChronicleRanges,
  setNpcInteractionLogs
} from '../utils/interaction-system'
import {
  buildInteractionPromptPayload,
  parseInteractionResponse
} from '../utils/interaction-runtime'
import * as THREE from 'three'
import { DLC_UI_LABEL_PATHS, getDlcUiLabel, getDlcVariableDisplayName } from '../utils/dlc-variable-design'
import defaultMaleIcon from '../assets/default_male_icon.png'
import defaultFemaleIcon from '../assets/default_female_icon.png'
import {
  buildCharacterWorldBookEntryDraft,
  buildCharacterWorldBookToon,
  getDefaultNpcWorldBookExtractPrompt,
  normalizeCharacterWorldBookKeywords,
  normalizeNpcWorldBookApiResult,
  renderNpcWorldBookExtractPrompt
} from '../utils/npc-worldbook'

const props = defineProps({
  visible: {
    type: Boolean,
    default: false
  },
  character: {
    type: Object,
    default: () => ({})
  },
  autoOpenInteraction: {
    type: Boolean,
    default: false
  },
  initialInteractionId: {
    type: String,
    default: ''
  }
})

const emit = defineEmits(['close'])
const store = useAppStore()
const variableSystem = useVariableSystem()
const dialog = useDialog()
const notification = useNotification()
const { callAI, parseJSON } = useApi()
const characterPortrait = useCharacterPortrait()
const {
  saveExternalImageToGallery,
  resolveCharacterPortraitFromGallery,
  getImageUrl: getStoryImageUrl
} = useStoryImage()
const dlcVariableDesign = computed(() => {
  const configDesign = store.config?.variableSystem?.dlcVariableDesign
  if (configDesign) return configDesign

  const creationDlcSnapshot = Array.isArray(store.gameGlobalVars)
    ? store.gameGlobalVars.find(item => item?.name === 'creationDlcSnapshot')?.value
    : null

  return creationDlcSnapshot?.data?.variableDesign || null
})
const characterBasePath = computed(() => props.character?.isPlayer ? '/player' : '/npcs/[NPC_ID]')

function getCharacterFieldLabel(canonicalPath, fallback) {
  return getDlcVariableDisplayName(dlcVariableDesign.value, canonicalPath, fallback) || fallback
}

function getCharacterUiLabel(canonicalPath, fallback) {
  return getDlcUiLabel(dlcVariableDesign.value, canonicalPath, fallback) || fallback
}

function getCharacterAttributeLabel(attrKey, fallback = attrKey) {
  return getCharacterFieldLabel(`${characterBasePath.value}/属性/${attrKey}`, fallback)
}

function getCharacterCanonicalPath(relativePath = '') {
  return joinBasePath(characterBasePath.value, relativePath)
}

function normalizeCharacterFieldCandidates(...groups) {
  const flattened = groups.flatMap(group => (Array.isArray(group) ? group : [group]))
  return Array.from(new Set(
    flattened
      .map(item => String(item ?? '').trim())
      .filter(Boolean)
  ))
}

function getPathLeaf(path = '') {
  const segments = String(path || '').split('/').filter(Boolean)
  return segments.length ? segments[segments.length - 1] : ''
}

function hasOwnCharacterField(source, key) {
  return !!source && typeof source === 'object' && Object.prototype.hasOwnProperty.call(source, key)
}

function getCharacterFieldCandidates(canonicalPath, fallbackKeys = []) {
  const canonicalLeaf = getPathLeaf(canonicalPath)
  return normalizeCharacterFieldCandidates(
    getCharacterFieldLabel(canonicalPath, canonicalLeaf),
    fallbackKeys,
    canonicalLeaf
  )
}

function collectCharacterFieldEntries(source = props.character, canonicalPath = '', fallbackKeys = []) {
  if (!source || typeof source !== 'object') return []
  return getCharacterFieldCandidates(canonicalPath, fallbackKeys)
    .filter(key => hasOwnCharacterField(source, key))
    .map(key => ({
      key,
      value: source[key]
    }))
}

function readCharacterFieldEntry(source = props.character, canonicalPath = '', fallbackKeys = []) {
  const [entry] = collectCharacterFieldEntries(source, canonicalPath, fallbackKeys)
  return entry || { key: undefined, value: undefined }
}

function readCharacterFieldValue(source = props.character, canonicalPath = '', fallbackKeys = []) {
  return readCharacterFieldEntry(source, canonicalPath, fallbackKeys).value
}

function readCharacterObjectValue(source = props.character, canonicalPath = '', fallbackKeys = []) {
  const entries = collectCharacterFieldEntries(source, canonicalPath, fallbackKeys)
  let merged = null

  entries.forEach(({ value }) => {
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      merged = merged ? { ...merged, ...value } : { ...value }
    }
  })

  return merged
}

function normalizeCharacterListValue(value) {
  if (Array.isArray(value)) {
    return value.filter(item => item != null)
  }
  if (value && typeof value === 'object') {
    return Object.values(value).filter(item => item != null)
  }
  return []
}

function readCharacterListValue(source = props.character, canonicalPath = '', fallbackKeys = []) {
  const entries = collectCharacterFieldEntries(source, canonicalPath, fallbackKeys)

  for (const { value } of entries) {
    const normalized = normalizeCharacterListValue(value)
    if (normalized.length > 0) {
      return normalized
    }
  }

  for (const { value } of entries) {
    if (Array.isArray(value)) {
      return value.filter(item => item != null)
    }
    if (value && typeof value === 'object') {
      return Object.values(value).filter(item => item != null)
    }
  }

  return []
}

const characterAttributes = computed(() => {
  const rawAttributes = readCharacterObjectValue(
    props.character,
    getCharacterCanonicalPath('属性'),
    ['属性', 'attributes']
  )

  return rawAttributes ? { ...rawAttributes } : {}
})

function normalizeAttributeCandidates(...groups) {
  const flattened = groups.flatMap(group => (Array.isArray(group) ? group : [group]))
  return Array.from(new Set(
    flattened
      .map(item => String(item ?? '').trim())
      .filter(Boolean)
  ))
}

function hasOwnAttributeValue(source, key) {
  return !!source && typeof source === 'object' && Object.prototype.hasOwnProperty.call(source, key)
}

function readCharacterAttributeEntry(attrs = {}, candidates = []) {
  for (const key of candidates) {
    if (hasOwnAttributeValue(attrs, key)) {
      return {
        key,
        value: attrs[key]
      }
    }
  }

  return {
    key: undefined,
    value: undefined
  }
}

function readCharacterAttributeValue(attrs = {}, candidates = []) {
  return readCharacterAttributeEntry(attrs, candidates).value
}

function buildCharacterAttributeCandidates(attrKey, fallbackKeys = []) {
  return normalizeAttributeCandidates(
    getCharacterAttributeLabel(attrKey, attrKey),
    fallbackKeys
  )
}

function buildCharacterStatMaxCandidates(attrKey, fallbackKeys = []) {
  const displayKey = getCharacterAttributeLabel(attrKey, attrKey)
  return normalizeAttributeCandidates(
    `${displayKey}最大值`,
    `${displayKey}上限`,
    fallbackKeys
  )
}

function parseCharacterStatValue(rawValue) {
  if (typeof rawValue === 'string' && rawValue.includes('/')) {
    const [currentRaw, maxRaw] = rawValue.split('/')
    return {
      current: parseInt(currentRaw, 10) || 0,
      max: parseInt(maxRaw, 10) || 0,
      hasExplicitMax: true
    }
  }

  const numericValue = parseInt(rawValue, 10) || 0
  return {
    current: numericValue,
    max: numericValue,
    hasExplicitMax: false
  }
}

function resolveCharacterStat(attrs = {}, {
  attrKey,
  currentFallbackKeys = [],
  maxFallbackKeys = [],
  defaultMax = 100
}) {
  const currentEntry = readCharacterAttributeEntry(
    attrs,
    buildCharacterAttributeCandidates(attrKey, currentFallbackKeys)
  )
  const maxEntry = readCharacterAttributeEntry(
    attrs,
    buildCharacterStatMaxCandidates(attrKey, maxFallbackKeys)
  )

  const currentValue = currentEntry.value
  const maxValue = maxEntry.value

  if (currentValue === undefined && maxValue === undefined) {
    return {
      current: 0,
      max: defaultMax,
      currentSourceKey: undefined,
      maxSourceKey: undefined
    }
  }

  const parsedCurrent = currentValue !== undefined
    ? parseCharacterStatValue(currentValue)
    : { current: 0, max: 0, hasExplicitMax: false }

  if (parsedCurrent.hasExplicitMax) {
    return {
      current: Math.max(0, parsedCurrent.current),
      max: parsedCurrent.max > 0 ? parsedCurrent.max : defaultMax,
      currentSourceKey: currentEntry.key,
      maxSourceKey: maxEntry.key
    }
  }

  const normalizedCurrent = Math.max(0, parsedCurrent.current)
  const parsedMax = maxValue !== undefined ? parseInt(maxValue, 10) || 0 : 0
  const normalizedMax = parsedMax > 0 ? parsedMax : (normalizedCurrent > 0 ? normalizedCurrent : defaultMax)

  return {
    current: normalizedCurrent,
    max: normalizedMax,
    currentSourceKey: currentEntry.key,
    maxSourceKey: maxEntry.key
  }
}

function getCharacterEquipmentRootLabel(fallback = '装备列表') {
  return getCharacterFieldLabel(`${characterBasePath.value}/装备列表`, fallback) || fallback
}

function getCharacterEquipmentLabel(slotKey, fallback) {
  return getCharacterFieldLabel(`${characterBasePath.value}/装备列表/${slotKey}`, fallback) || fallback
}

function getCharacterEquipmentKeyCandidates(slotKey) {
  const candidates = [slotKey]

  if (slotKey === 'main_hand') {
    candidates.push('weapon', '右手', '武器', '主手', getCharacterEquipmentLabel('main_hand', '右手'))
  }
  if (slotKey === 'off_hand') {
    candidates.push('左手', '副手', '盾牌', getCharacterEquipmentLabel('off_hand', '左手'))
  }
  if (slotKey === 'head') {
    candidates.push('头部', '头甲', '帽子', getCharacterEquipmentLabel('head', '头部'))
  }
  if (slotKey === 'body') {
    candidates.push('身体', '护甲', getCharacterEquipmentLabel('body', '身体'))
  }
  if (slotKey === 'neck') {
    candidates.push('饰品', '项链', '戒指', getCharacterEquipmentLabel('neck', '饰品'))
  }

  return Array.from(new Set(candidates.map(key => String(key ?? '').trim()).filter(Boolean)))
}

function pickCharacterEquipmentContainer(...sources) {
  for (const source of sources) {
    if (
      source &&
      typeof source === 'object' &&
      !Array.isArray(source) &&
      Object.keys(source).length > 0
    ) {
      return source
    }
  }
  for (const source of sources) {
    if (source && typeof source === 'object' && !Array.isArray(source)) {
      return source
    }
  }
  return {}
}

function getCharacterEquipmentContainer() {
  return pickCharacterEquipmentContainer(
    readCharacterObjectValue(
      props.character,
      getCharacterCanonicalPath('装备列表'),
      ['装备列表', 'equipment', '装备']
    ),
    props.character?.装备列表,
    props.character?.equipment,
    props.character?.装备
  )
}

const characterEquipmentListTitle = computed(() => getCharacterEquipmentRootLabel('装备列表'))
const characterEquipmentSlotLabels = computed(() => ({
  main_hand: getCharacterEquipmentLabel('main_hand', '右手'),
  off_hand: getCharacterEquipmentLabel('off_hand', '左手'),
  head: getCharacterEquipmentLabel('head', '头部'),
  body: getCharacterEquipmentLabel('body', '身体'),
  neck: getCharacterEquipmentLabel('neck', '饰品')
}))

const characterLevelLabel = computed(() => getCharacterFieldLabel(`${characterBasePath.value}/等级`, '等级'))
const characterExpLabel = computed(() => getCharacterFieldLabel(`${characterBasePath.value}/经验`, '经验'))
const characterRaceLabel = computed(() => getCharacterFieldLabel(`${characterBasePath.value}/种族`, '种族'))
const characterAgeLabel = computed(() => getCharacterFieldLabel(`${characterBasePath.value}/年龄`, '年龄'))
const characterJobLabel = computed(() => getCharacterFieldLabel(`${characterBasePath.value}/职业`, '职业'))
const characterRankLabel = computed(() => getCharacterFieldLabel(`${characterBasePath.value}/冒险等级`, '冒险等级'))
const characterCategoryLabel = computed(() => getCharacterFieldLabel('/npcs/[NPC_ID]/人物分类', '人物分类'))
const characterLocationLabel = computed(() => getCharacterFieldLabel(`${characterBasePath.value}/location`, '位置'))
const characterStatusLabel = computed(() => getCharacterFieldLabel(`${characterBasePath.value}/属性/状态`, '状态'))
const characterFavorLabel = computed(() => getCharacterFieldLabel(`${characterBasePath.value}/属性/好感度`, '好感'))
const npcAttributesTitle = computed(() => getCharacterUiLabel(DLC_UI_LABEL_PATHS.NPC_ATTRIBUTES, '属性'))
const npcInfoTitle = computed(() => getCharacterUiLabel(DLC_UI_LABEL_PATHS.NPC_INFO, '信息'))
const npcBaseProfileTitle = computed(() => getCharacterUiLabel(DLC_UI_LABEL_PATHS.NPC_BASE_PROFILE, '基础档案'))

const characterName = computed(() => {
  const rawName = readCharacterFieldValue(
    props.character,
    getCharacterCanonicalPath('姓名'),
    ['姓名', 'name']
  )
  if (rawName && typeof rawName === 'object') {
    return pickFirstText(rawName.名称, rawName.name, rawName.label) || 'UNKNOWN'
  }
  return pickFirstText(rawName, props.character?.姓名, props.character?.name) || 'UNKNOWN'
})

const characterTitle = computed(() => pickFirstText(
  readCharacterFieldValue(props.character, getCharacterCanonicalPath('称号'), ['称号', 'title']),
  props.character?.称号,
  props.character?.title
))

const characterLevelValue = computed(() => {
  const rawLevel = pickFirstValue(
    readCharacterFieldValue(props.character, getCharacterCanonicalPath('等级'), ['等级', 'level']),
    props.character?.等级,
    props.character?.level
  )
  return rawLevel ?? 1
})

const characterExpValue = computed(() => {
  const rawExp = pickFirstValue(
    readCharacterFieldValue(props.character, getCharacterCanonicalPath('经验'), ['经验', 'exp', 'experience']),
    props.character?.经验,
    props.character?.exp,
    props.character?.experience
  )
  const numericExp = Number(rawExp)
  return Number.isFinite(numericExp) ? Math.max(0, Math.floor(numericExp)) : 0
})

const characterExpCap = computed(() => {
  const explicitCap = pickFirstValue(
    readCharacterFieldValue(props.character, getCharacterCanonicalPath('升级所需经验'), ['升级所需经验', 'expCap', 'experienceCap', 'nextLevelExp']),
    props.character?.升级所需经验,
    props.character?.expCap,
    props.character?.experienceCap,
    props.character?.nextLevelExp
  )
  const numericCap = Number(explicitCap)
  if (Number.isFinite(numericCap) && numericCap > 0) {
    return Math.floor(numericCap)
  }

  const numericLevel = Number(characterLevelValue.value)
  const safeLevel = Number.isFinite(numericLevel) ? Math.max(1, Math.floor(numericLevel)) : 1
  return safeLevel * 100
})

const characterExpPercent = computed(() => {
  if (characterExpCap.value <= 0) return 0
  return Math.min(100, Math.max(0, Math.floor((characterExpValue.value / characterExpCap.value) * 100)))
})

const characterAgeValue = computed(() => {
  const rawAge = pickFirstValue(
    readCharacterFieldValue(props.character, getCharacterCanonicalPath('年龄'), ['年龄', 'age']),
    props.character?.年龄,
    props.character?.age
  )
  return rawAge ?? '未知'
})

const characterGenderValue = computed(() => pickFirstText(
  readCharacterFieldValue(props.character, getCharacterCanonicalPath('性别'), ['性别', 'gender']),
  props.character?.性别,
  props.character?.gender
) || '未知')

const characterJobValue = computed(() => {
  const rawJob = pickFirstValue(
    readCharacterFieldValue(props.character, getCharacterCanonicalPath('职业'), ['职业', 'job']),
    props.character?.职业,
    props.character?.job
  )
  return rawJob ?? '无'
})

const characterInnerThoughts = computed(() => pickFirstText(
  readCharacterFieldValue(props.character, getCharacterCanonicalPath('内心想法'), ['内心想法', 'innerThoughts']),
  props.character?.内心想法,
  props.character?.innerThoughts
))

const characterAppearance = computed(() => pickFirstText(
  readCharacterFieldValue(props.character, getCharacterCanonicalPath('外貌'), ['外貌', 'appearance']),
  props.character?.外貌,
  props.character?.appearance
) || '没有明显的特征记录。')

const characterClothing = computed(() => pickFirstText(
  readCharacterFieldValue(props.character, getCharacterCanonicalPath('穿着'), ['穿着', 'outfit', 'clothing']),
  props.character?.穿着,
  props.character?.outfit,
  props.character?.clothing
) || '普通的装束。')

const characterCurrentAction = computed(() => pickFirstText(
  readCharacterFieldValue(props.character, getCharacterCanonicalPath('当前行动'), ['当前行动']),
  props.character?.当前行动
))

const characterShortTermGoal = computed(() => pickFirstText(
  readCharacterFieldValue(props.character, getCharacterCanonicalPath('短期目标'), ['短期目标']),
  props.character?.短期目标
))

const characterLongTermGoal = computed(() => pickFirstText(
  readCharacterFieldValue(props.character, getCharacterCanonicalPath('长期目标'), ['长期目标']),
  props.character?.长期目标
))

const characterPersonality = computed(() => pickFirstText(
  readCharacterFieldValue(props.character, getCharacterCanonicalPath('性格'), ['性格', '性格特征', 'personality']),
  props.character?.性格,
  props.character?.性格特征,
  props.character?.personality
) || '无法捉摸的性格。')

const characterBackground = computed(() => pickFirstText(
  readCharacterFieldValue(props.character, getCharacterCanonicalPath('背景'), ['背景', 'background', '经历']),
  props.character?.背景,
  props.character?.background,
  props.character?.经历
) || '在历史的长河中，没有留下太多关于TA的笔墨...')

const characterGoldValue = computed(() => {
  const gold = pickFirstValue(
    readCharacterAttributeValue(
      characterAttributes.value,
      buildCharacterAttributeCandidates('金币', ['金币', 'gold'])
    ),
    readCharacterFieldValue(props.character, getCharacterCanonicalPath('金币'), ['金币', 'gold']),
    props.character?.gold
  )
  return gold ?? 0
})

// AI 画像生成状态
const portraitGenStage = ref('') // '', 'generating_prompt', 'generating_image', 'applying', 'done', 'error'
const portraitGenDetail = ref('')
const portraitGenCharId = ref('') // 记录当前正在生成画像的角色ID，用于防止切换角色后状态错乱

const isThoughtExpanded = ref(false)
const currentTab = ref('attributes')
const showAttributeMainDisplay = ref(false) // Toggle between portrait info (false) and chart (true)
const selectedTalentIndex = ref(-1)
const talentTreeGraph = ref([])
const panState = ref({ x: 0, y: 0, scale: 1, isDragging: false, lastX: 0, lastY: 0 })
const showUploadMenu = ref(false)
const showFullPortrait = ref(false)
const threeContainer = ref(null)
const fileInput = ref(null)
const showInteractionModal = ref(false)
const interactionModalRef = ref(null)
const matchedPortraitUrl = ref('')
const realPortraitUrl = computed(() => String(props.character?.portraitUrl || matchedPortraitUrl.value || '').trim())
const defaultPortraitIconUrl = computed(() => {
  const gender = String(characterGenderValue.value || '').trim().toLowerCase()
  if (['女', '雌', 'female', 'woman', 'girl'].includes(gender)) return defaultFemaleIcon
  return defaultMaleIcon
})
const displayPortraitUrl = computed(() => realPortraitUrl.value || defaultPortraitIconUrl.value)
const hasCustomPortrait = computed(() => Boolean(realPortraitUrl.value))

watch(
  [() => props.character, () => store.storyImageTasks],
  async () => {
    if (props.character?.portraitUrl) {
      matchedPortraitUrl.value = ''
      return
    }

    const matchedTask = resolveCharacterPortraitFromGallery(props.character)
    if (!matchedTask) {
      matchedPortraitUrl.value = ''
      return
    }

    try {
      matchedPortraitUrl.value = await getStoryImageUrl(matchedTask) || ''
    } catch (error) {
      console.warn('[CharacterDetailModal] 加载匹配画廊形象失败:', error)
      matchedPortraitUrl.value = ''
    }
  },
  { immediate: true, deep: true }
)
const interactionRequestPending = ref(false)
const lastAutoOpenedInteractionKey = ref('')
const worldBookExtractPacks = ref([])
const worldBookExtractTargetPackId = ref('')
const worldBookExtractUseApi = ref(false)
const worldBookExtractApiPresetId = ref('')
const worldBookExtractPrompt = ref(getDefaultNpcWorldBookExtractPrompt())
const worldBookExtractKeywordText = ref('')
const worldBookExtractContent = ref('')
const worldBookExtractToon = ref('')
const worldBookExtractError = ref('')
const worldBookExtractResultSource = ref('')
const worldBookExtractContentRef = ref(null)
const showWorldBookExtractModal = ref(false)
const isGeneratingWorldBookExtractPreview = ref(false)

function toggleMainDisplay() {
  soundManager.playTabSwitch()
  showAttributeMainDisplay.value = !showAttributeMainDisplay.value
}

const tabs = [
  { key: 'attributes', label: '能力', icon: 'fas fa-id-card' },
  { key: 'inventory', label: '背包', icon: 'fas fa-box-open' },
  { key: 'talents', label: '赋能', icon: 'fas fa-magic' },
  { key: 'equipment', label: '装备', icon: 'fas fa-tshirt' },
  { key: 'secrets', label: '秘闻', icon: 'fas fa-book-open' },
  { key: 'settings', label: '设置', icon: 'fas fa-cog' },
]

const characterCategory = computed(() => {
  const raw = pickFirstText(
    readCharacterFieldValue(
      props.character,
      getCharacterCanonicalPath('人物分类'),
      ['人物分类', '在场状态', '登场状态', 'category']
    ),
    props.character?.人物分类,
    props.character?.在场状态,
    props.character?.登场状态,
    props.character?.category
  ) || '在场'
  return ['在场', '离场', '重点'].includes(raw) ? raw : '在场'
})

function setCharacterCategory(status) {
  if (props.character.id) {
    variableSystem.updateCharacterData(props.character.id, { 人物分类: status })
    soundManager.playClick()
  }
}

const adventureRank = computed(() => {
  const rawRank = pickFirstValue(
    readCharacterFieldValue(
      props.character,
      getCharacterCanonicalPath('冒险等级'),
      ['冒险等级', 'adventureRank']
    ),
    props.character?.冒险等级,
    props.character?.adventureRank
  )
  return rawRank ?? '无'
})

const rankDisplay = computed(() => {
  const raw = String(adventureRank.value).toUpperCase().replace('级', '').trim()
  
  const map = {
    'F': { en: 'STONE', cn: '石块', color: '#9ca3af' },
    'E': { en: 'IRON', cn: '黑铁', color: '#4b5563' },
    'D': { en: 'COPPER', cn: '赤铜', color: '#b45309' },
    'C': { en: 'BRONZE', cn: '青铜', color: '#15803d' },
    'B': { en: 'SILVER', cn: '白银', color: '#94a3b8' },
    'A': { en: 'GOLD', cn: '黄金', color: '#eab308' },
    'S': { en: 'PLATINUM', cn: '白金', color: '#06b6d4' },
    'SS': { en: 'MITHRIL', cn: '秘银', color: '#6366f1' },
    'SSS': { en: 'ADAMANTITE', cn: '精金', color: '#ef4444' }
  }
  
  if (map[raw]) return map[raw]
  
  return {
    en: 'RANK',
    cn: raw,
    color: '#a8a29e'
  }
})

const attributeVisualConfig = {
  '力量': { badge: 'STR', code: 'POWER', accent: '#ef4444', soft: 'rgba(239, 68, 68, 0.18)' },
  '敏捷': { badge: 'DEX', code: 'AGILE', accent: '#22c55e', soft: 'rgba(34, 197, 94, 0.18)' },
  '体质': { badge: 'VIT', code: 'VIGOR', accent: '#ec4899', soft: 'rgba(236, 72, 153, 0.18)' },
  '智力': { badge: 'INT', code: 'MIND', accent: '#3b82f6', soft: 'rgba(59, 130, 246, 0.18)' },
  '魅力': { badge: 'CHA', code: 'CHARM', accent: '#f97316', soft: 'rgba(249, 115, 22, 0.18)' },
  '法力': { badge: 'MND', code: 'MANA', accent: '#a855f7', soft: 'rgba(168, 85, 247, 0.18)' }
}

const attributeFallbackPalette = [
  { accent: '#b45309', soft: 'rgba(180, 83, 9, 0.18)' },
  { accent: '#0f766e', soft: 'rgba(15, 118, 110, 0.18)' },
  { accent: '#7c3aed', soft: 'rgba(124, 58, 237, 0.18)' },
  { accent: '#1d4ed8', soft: 'rgba(29, 78, 216, 0.18)' },
  { accent: '#be123c', soft: 'rgba(190, 18, 60, 0.18)' },
  { accent: '#15803d', soft: 'rgba(21, 128, 61, 0.18)' },
  { accent: '#c2410c', soft: 'rgba(194, 65, 12, 0.18)' },
  { accent: '#0369a1', soft: 'rgba(3, 105, 161, 0.18)' }
]

function getStableAttributePaletteMeta(key = '') {
  let hash = 0
  for (const char of String(key || '').trim()) {
    hash = (hash * 31 + (char.codePointAt(0) || 0)) >>> 0
  }
  return attributeFallbackPalette[hash % attributeFallbackPalette.length]
}

function getAttributeVisualMeta(key) {
  const normalizedKey = String(key || '').trim()
  if (attributeVisualConfig[normalizedKey]) {
    return attributeVisualConfig[normalizedKey]
  }

  const paletteMeta = getStableAttributePaletteMeta(normalizedKey)
  const asciiBadge = normalizedKey.replace(/[^A-Za-z0-9]/g, '').toUpperCase()

  return {
    badge: asciiBadge.slice(0, 3) || normalizedKey.slice(0, 1) || '?',
    code: 'ATTR',
    accent: paletteMeta.accent,
    soft: paletteMeta.soft
  }
}

function getAttributeBadgeText(key) {
  return getAttributeVisualMeta(key).badge
}

function getAttributeCode(key) {
  return getAttributeVisualMeta(key).code
}

function getDisplayAttributeLabel(key) {
  return getCharacterAttributeLabel(key, key)
}

function getAttributeCardStyle(key) {
  const meta = getAttributeVisualMeta(key)
  return {
    '--attr-accent': meta.accent,
    '--attr-accent-soft': meta.soft
  }
}

function getStatusAccentColor(status) {
  const cls = getStatusClass(status)
  if (cls === 'status-normal') return '#15803d'
  if (cls === 'status-injured') return '#b45309'
  if (cls === 'status-debuff') return '#7e22ce'
  return '#8c7356'
}

function getInfoCardStyle(type, value) {
  if (type === 'status') {
    return { '--info-accent': getStatusAccentColor(value) }
  }
  if (type === 'favor') {
    return { '--info-accent': getFavorabilityColor(value) }
  }
  return {}
}

function close() {
  soundManager.playHologramClose()
  emit('close')
}

function normalizeInteractionConfigInStore() {
  const normalized = normalizeInteractionSystemConfig(store.config?.interactionSystem || {})
  store.config.interactionSystem = normalized
  return normalized
}

function openInteractionModal() {
  if (isPlayer.value) return
  soundManager.playHologramOpen()
  normalizeInteractionConfigInStore()
  showInteractionModal.value = true
}

function handleInteractionModalClose() {
  soundManager.playHologramClose()
  showInteractionModal.value = false
}

watch(
  () => [props.visible, props.autoOpenInteraction, props.initialInteractionId, props.character?.id],
  async ([visible, autoOpenInteraction, initialInteractionId, characterId]) => {
    const requestKey = visible && autoOpenInteraction && characterId
      ? `${characterId}::${String(initialInteractionId || 'latest')}`
      : ''

    if (!requestKey) {
      lastAutoOpenedInteractionKey.value = ''
      return
    }

    if (lastAutoOpenedInteractionKey.value === requestKey) return

    await nextTick()
    if (!props.visible || !props.autoOpenInteraction) return

    openInteractionModal()
    lastAutoOpenedInteractionKey.value = requestKey
  },
  { immediate: true }
)

async function handleOpenInteractionSettings() {
  soundManager.playClick()
  normalizeInteractionConfigInStore()
  await dialog.alert('互动设置页将在下一步接入。当前已完成互动入口、独立互动页、配置模型与 AI 调用链骨架。')
}

function getInteractionApiConfig(presetId) {
  let apiConfig = { ...store.currentApiConfig }
  if (!presetId) return apiConfig

  const preset = store.globalConfig.apiPresets?.find(p => p.id === presetId)
  if (!preset) return apiConfig

  if (preset.parameters && typeof preset.parameters === 'object') {
    apiConfig = { ...apiConfig, ...preset.parameters }
  }

  if (!preset.data || typeof preset.data !== 'object') return apiConfig

  const data = preset.data
  const provider = data.provider || apiConfig.provider || 'openai'
  const providerConfig = data.providers?.[provider] || {}

  const normalizeReasoningEffort = (value) => {
    if (typeof value !== 'string') return ''
    const normalized = value.trim().toLowerCase()
    return ['low', 'medium', 'high'].includes(normalized) ? normalized : ''
  }

  return {
    ...apiConfig,
    ...data,
    provider,
    url: providerConfig.url || data.url || apiConfig.url || '',
    useProxy: providerConfig.useProxy ?? data.useProxy ?? apiConfig.useProxy ?? false,
    proxyUrl: providerConfig.proxyUrl || data.proxyUrl || apiConfig.proxyUrl || '',
    proxyPassword: providerConfig.proxyPassword || data.proxyPassword || apiConfig.proxyPassword || '',
    key: providerConfig.key || data.key || apiConfig.key || '',
    model: providerConfig.model || data.model || apiConfig.model || '',
    stream: data.stream !== undefined ? data.stream : (apiConfig.stream !== undefined ? apiConfig.stream : true),
    context_size: data.context_size !== undefined ? Number(data.context_size) : (apiConfig.context_size ?? 8192),
    max_tokens: data.max_tokens !== undefined ? Number(data.max_tokens) : (apiConfig.max_tokens ?? 500),
    temperature: data.temperature !== undefined ? Number(data.temperature) : (apiConfig.temperature !== undefined ? Number(apiConfig.temperature) : 0.7),
    top_p: data.top_p !== undefined ? Number(data.top_p) : (apiConfig.top_p !== undefined ? Number(apiConfig.top_p) : 1.0),
    frequency_penalty: data.frequency_penalty !== undefined ? Number(data.frequency_penalty) : (apiConfig.frequency_penalty ?? 0),
    presence_penalty: data.presence_penalty !== undefined ? Number(data.presence_penalty) : (apiConfig.presence_penalty ?? 0),
    top_k: data.top_k !== undefined ? Number(data.top_k) : (apiConfig.top_k ?? 0),
    web_search: data.web_search === true ? true : apiConfig.web_search === true,
    reasoning_effort: normalizeReasoningEffort(data.reasoning_effort ?? apiConfig.reasoning_effort)
  }
}

function resolveInteractionOperations(operations = [], npcId = '') {
  const safeNpcId = String(npcId || '').trim()
  if (!safeNpcId) return Array.isArray(operations) ? operations : []

  return (Array.isArray(operations) ? operations : []).map((operation) => {
    if (!operation || typeof operation !== 'object') return operation
    const nextPath = typeof operation.path === 'string'
      ? operation.path
        .replace(/\[NPC_ID\]/g, safeNpcId)
        .replace(/<NPC_ID>/g, safeNpcId)
        .replace(/NPC_ID/g, safeNpcId)
      : operation.path

    return {
      ...operation,
      path: nextPath
    }
  })
}

async function persistInteractionConfig() {
  if (typeof store.saveGame === 'function') {
    await store.saveGame()
  }
}

function cloneInteractionSnapshot(value) {
  if (!value || typeof value !== 'object') return null
  try {
    return JSON.parse(JSON.stringify(value))
  } catch (error) {
    return null
  }
}

function getInteractionLogsForNpc(config, npcId) {
  const safeNpcId = String(npcId || '').trim()
  if (!safeNpcId) return []
  return Array.isArray(config?.interactionLogs?.[safeNpcId])
    ? config.interactionLogs[safeNpcId]
    : []
}

function updateInteractionLogContent(logs, entryId, content) {
  let updatedEntry = null
  const nextLogs = (Array.isArray(logs) ? logs : []).map((entry) => {
    if (entry?.id !== entryId) return entry
    updatedEntry = {
      ...entry,
      content,
      editedAt: Date.now()
    }
    return updatedEntry
  })
  return { nextLogs, updatedEntry }
}

function findInteractionUserEntryInfo(logs = [], targetIndex = -1) {
  const safeLogs = Array.isArray(logs) ? logs : []
  const targetEntry = safeLogs[targetIndex]
  if (!targetEntry) {
    return { userIndex: -1, userEntry: null }
  }

  if (targetEntry.role === 'user') {
    return { userIndex: targetIndex, userEntry: targetEntry }
  }

  const replyToId = String(targetEntry.replyToId || '').trim()
  let userIndex = replyToId
    ? safeLogs.findIndex((entry) => entry?.id === replyToId)
    : -1

  if (userIndex === -1) {
    const interactionId = String(targetEntry.interactionId || '').trim()
    if (interactionId) {
      userIndex = safeLogs.findIndex((entry) => {
        return entry?.role === 'user' && String(entry?.interactionId || '').trim() === interactionId
      })
    }
  }

  if (userIndex === -1) {
    for (let index = targetIndex - 1; index >= 0; index -= 1) {
      if (safeLogs[index]?.role === 'user') {
        userIndex = index
        break
      }
    }
  }

  return {
    userIndex,
    userEntry: userIndex >= 0 ? safeLogs[userIndex] : null
  }
}

function normalizeInteractionAdventureText(value = '') {
  return String(value ?? '').replace(/\r\n/g, '\n').trim()
}

function buildInteractionAdventureInputText(userEntry = {}, assistantEntry = {}) {
  const npcName = normalizeInteractionAdventureText(characterName.value || props.character?.name || props.character?.姓名 || '当前人物')
  const userText = normalizeInteractionAdventureText(userEntry.content)
  const replyText = normalizeInteractionAdventureText(assistantEntry.content)
  const innerThoughts = normalizeInteractionAdventureText(assistantEntry.innerThoughts)
  const variableChangeText = Array.isArray(assistantEntry.variableChanges)
    ? assistantEntry.variableChanges
      .map(change => normalizeInteractionAdventureText(change?.label || change?.content || change?.text || change?.name))
      .filter(Boolean)
      .join('；')
    : ''

  const lines = [`【人物互动：${npcName}】`]
  if (userText) lines.push(`我：${userText}`)
  if (replyText) lines.push(`${npcName}：${replyText}`)
  if (innerThoughts) lines.push(`（${npcName}的内心想法：${innerThoughts}）`)
  if (variableChangeText) lines.push(`互动影响：${variableChangeText}`)

  return lines.join('\n').trim()
}

function sendInteractionToAdventureInput(userEntry = {}, assistantEntry = {}) {
  if (assistantEntry?.role !== 'assistant') return false
  const text = buildInteractionAdventureInputText(userEntry, assistantEntry)
  if (!text || typeof store.setPendingAdventureInputText !== 'function') return false
  store.setPendingAdventureInputText(text)
  return true
}

async function executeInteractionRequest({ npcId, userEntry }) {
  let currentConfig = normalizeInteractionConfigInStore()

  try {
    const promptPayload = buildInteractionPromptPayload({
      interactionConfig: currentConfig,
      character: props.character,
      variableState: variableSystem.createPromptSnapshot(),
      interactionLogs: getInteractionLogsForNpc(currentConfig, npcId),
      userInput: userEntry.content
    })

    const apiConfig = getInteractionApiConfig(currentConfig.apiPresetId)
    const response = await callAI(
      { ...apiConfig, stream: false, skipPromptBuild: true },
      promptPayload.messages,
      null,
      null
    )

    const rawContent = response?.content || String(response || '')
    const parsed = parseInteractionResponse(rawContent)
    const resolvedOperations = resolveInteractionOperations(parsed.operations, npcId)

    let hasUpdates = false
    if (resolvedOperations.length > 0) {
      const patchPayload = `<variables>${JSON.stringify(resolvedOperations)}</variables>`
      const patchResult = variableSystem.processVariablePatch(patchPayload)
      hasUpdates = patchResult?.hasUpdates === true
    }

    const assistantEntry = {
      id: generateInteractionId('assistant'),
      role: 'assistant',
      content: parsed.reply || '（对方沉默了一瞬，没有给出清晰回答）',
      innerThoughts: parsed.innerThoughts || '',
      variableChanges: parsed.variableChanges || [],
      timestamp: Date.now(),
      interactionId: userEntry.interactionId || userEntry.id,
      replyToId: userEntry.id
    }

    currentConfig = normalizeInteractionConfigInStore()
    const logsAfterUser = getInteractionLogsForNpc(currentConfig, npcId)
    currentConfig = setNpcInteractionLogs(currentConfig, npcId, [...logsAfterUser, assistantEntry])
    store.config.interactionSystem = currentConfig
    await persistInteractionConfig()
    const adventureInputSent = sendInteractionToAdventureInput(userEntry, assistantEntry)

    if (parsed.parseError) {
      notification.warning(adventureInputSent ? '互动回复已收到，但结构化解析失败，已按纯文本写入日志并发送到冒险纪行正文输入框' : '互动回复已收到，但结构化解析失败，已按纯文本写入日志')
    } else if (hasUpdates) {
      notification.success(adventureInputSent ? '互动完成，变量已同步更新，已发送到冒险纪行正文输入框' : '互动完成，变量已同步更新')
    } else {
      notification.success(adventureInputSent ? '互动完成，已发送到冒险纪行正文输入框' : '互动完成')
    }

    return assistantEntry
  } catch (error) {
    const message = error?.message || '未知错误'
    currentConfig = normalizeInteractionConfigInStore()
    const logsAfterUser = getInteractionLogsForNpc(currentConfig, npcId)
    const errorEntry = {
      id: generateInteractionId('system'),
      role: 'system',
      content: `互动失败：${message}`,
      innerThoughts: '',
      variableChanges: [],
      timestamp: Date.now(),
      interactionId: userEntry.interactionId || userEntry.id,
      replyToId: userEntry.id
    }

    currentConfig = setNpcInteractionLogs(currentConfig, npcId, [...logsAfterUser, errorEntry])
    store.config.interactionSystem = currentConfig
    await persistInteractionConfig()
    notification.error(`互动失败：${message}`)
    return errorEntry
  }
}

async function handleInteractionSend(payload = {}) {
  const npcId = String(payload?.npcId || props.character?.id || '').trim()
  const content = String(payload?.content || '').trim()
  if (!npcId || !content || interactionRequestPending.value) return

  interactionRequestPending.value = true

  try {
    let currentConfig = normalizeInteractionConfigInStore()
    const existingLogs = getInteractionLogsForNpc(currentConfig, npcId)
    const userEntry = {
      id: generateInteractionId('user'),
      interactionId: generateInteractionId('interaction'),
      role: 'user',
      content,
      innerThoughts: '',
      variableChanges: [],
      timestamp: Date.now(),
      snapshotBefore: cloneInteractionSnapshot(
        typeof variableSystem.createAliasedSnapshot === 'function'
          ? variableSystem.createAliasedSnapshot()
          : variableSystem.createPromptSnapshot()
      )
    }

    currentConfig = setNpcInteractionLogs(currentConfig, npcId, [...existingLogs, userEntry])
    store.config.interactionSystem = currentConfig
    await persistInteractionConfig()

    await executeInteractionRequest({ npcId, userEntry })
  } finally {
    interactionRequestPending.value = false
  }
}

async function handleInteractionUpdateEntry(payload = {}) {
  const npcId = String(payload?.npcId || props.character?.id || '').trim()
  const entryId = String(payload?.entryId || payload?.id || '').trim()
  const content = String(payload?.content ?? '').trim()
  const innerThoughts = String(payload?.innerThoughts ?? '').trim()
  if (!npcId || !entryId) return

  let currentConfig = normalizeInteractionConfigInStore()
  const existingLogs = getInteractionLogsForNpc(currentConfig, npcId)
  const targetEntry = existingLogs.find((entry) => entry?.id === entryId)

  if (!targetEntry) {
    notification.error('未找到可编辑的互动消息')
    return
  }

  const isAssistantLike = targetEntry.role === 'assistant' || targetEntry.role === 'system'
  if (isAssistantLike) {
    if (!content && !innerThoughts) {
      notification.error('AI 回复与内心话不能同时为空')
      return
    }
  } else if (!content) {
    return
  }

  let updatedEntry = null
  const nextLogs = existingLogs.map((entry) => {
    if (entry?.id !== entryId) return entry

    updatedEntry = {
      ...entry,
      content,
      editedAt: Date.now()
    }

    if (isAssistantLike) {
      updatedEntry.innerThoughts = innerThoughts
    }

    return updatedEntry
  })

  currentConfig = setNpcInteractionLogs(currentConfig, npcId, nextLogs)
  store.config.interactionSystem = currentConfig
  await persistInteractionConfig()

  notification.success(updatedEntry.role === 'user' ? '玩家消息已更新' : '互动回复已更新（含内心话）')
}

async function handleInteractionResend(payload = {}) {
  const npcId = String(payload?.npcId || props.character?.id || '').trim()
  const entryId = String(payload?.entryId || payload?.id || '').trim()
  if (!npcId || !entryId || interactionRequestPending.value) return

  interactionRequestPending.value = true

  try {
    let currentConfig = normalizeInteractionConfigInStore()
    const existingLogs = getInteractionLogsForNpc(currentConfig, npcId)
    const userIndex = existingLogs.findIndex((entry) => entry?.id === entryId && entry?.role === 'user')

    if (userIndex === -1) {
      notification.error('未找到可重发的玩家消息')
      return
    }

    const targetUserEntry = existingLogs[userIndex]
    const rollbackSnapshot = cloneInteractionSnapshot(targetUserEntry?.snapshotBefore)

    if (rollbackSnapshot) {
      variableSystem.restoreSnapshot(rollbackSnapshot)
      notification.info('已回退该轮互动的变量更新，正在重新发送...')
    } else {
      notification.warning('该条互动缺少回退快照，将仅重新请求回复')
    }

    const truncatedLogs = existingLogs.slice(0, userIndex + 1)
    currentConfig = setNpcInteractionLogs(currentConfig, npcId, truncatedLogs)
    currentConfig = pruneNpcInteractionChronicleRanges(currentConfig, npcId, truncatedLogs)
    store.config.interactionSystem = currentConfig
    await persistInteractionConfig()

    await executeInteractionRequest({
      npcId,
      userEntry: truncatedLogs[truncatedLogs.length - 1]
    })
  } finally {
    interactionRequestPending.value = false
  }
}

async function handleInteractionDeleteEntry(payload = {}) {
  const npcId = String(payload?.npcId || props.character?.id || '').trim()
  const entryId = String(payload?.entryId || payload?.id || '').trim()
  if (!npcId || !entryId || interactionRequestPending.value) return

  interactionRequestPending.value = true

  try {
    let currentConfig = normalizeInteractionConfigInStore()
    const existingLogs = getInteractionLogsForNpc(currentConfig, npcId)
    const targetIndex = existingLogs.findIndex((entry) => entry?.id === entryId)

    if (targetIndex === -1) {
      notification.error('未找到可删除的互动消息')
      return
    }

    const targetEntry = existingLogs[targetIndex]
    const isAssistantLike = targetEntry?.role === 'assistant' || targetEntry?.role === 'system'
    const confirmMessage = isAssistantLike
      ? '确定要删除当前 AI 回复吗？这会回退本轮 AI 互动写入的变量，并清理该回复之后的互动记录。'
      : '确定要删除当前玩家输入吗？这会清理该输入及其关联回复。'
    const confirmed = await dialog.confirm(confirmMessage)

    if (!confirmed) return

    const { userIndex, userEntry } = findInteractionUserEntryInfo(existingLogs, targetIndex)
    const rollbackSnapshot = cloneInteractionSnapshot(
      userEntry?.snapshotBefore ||
      (isAssistantLike ? targetEntry?.snapshotBefore : null)
    )

    if (rollbackSnapshot) {
      variableSystem.restoreSnapshot(rollbackSnapshot)
    }

    const deleteStartIndex = isAssistantLike
      ? targetIndex
      : (userIndex >= 0 ? userIndex : targetIndex)

    const nextLogs = existingLogs.slice(0, deleteStartIndex)
    currentConfig = setNpcInteractionLogs(currentConfig, npcId, nextLogs)
    currentConfig = pruneNpcInteractionChronicleRanges(currentConfig, npcId, nextLogs)
    store.config.interactionSystem = currentConfig
    await persistInteractionConfig()

    if (isAssistantLike) {
      notification.success('已删除当前 AI 回复，并回退本轮互动变量')
    } else {
      notification.success('已删除当前玩家输入及其关联回复')
    }
  } finally {
    interactionRequestPending.value = false
  }
}

function switchTab(key) {
  soundManager.playTabSwitch()
  currentTab.value = key
  // Reset main display when switching tabs if needed, or keep state
  showAttributeMainDisplay.value = false
  if (key === 'talents') {
    selectedTalentIndex.value = -1
  }
  // 切换标签时清除物品和装备的选中状态
  selectedItemSlot.value = null
  selectedItemIndex.value = -1
}

const apiPresetOptions = computed(() => {
  return Array.isArray(store.globalConfig?.apiPresets) ? store.globalConfig.apiPresets : []
})

const canExtractCharacterWorldBook = computed(() => {
  return !isPlayer.value && Boolean(characterName.value && characterName.value !== 'UNKNOWN')
})

const characterWorldBookSummary = computed(() => ({
  name: characterName.value || '未知人物',
  race: displayRaceName.value || '未知种族',
  category: displayCharacterCategory.value || '在场',
  title: characterTitle.value || '',
  job: characterJobValue.value || '',
  level: characterLevelValue.value ?? '',
  gender: characterGenderValue.value || '',
  age: characterAgeValue.value ?? '',
  location: displayLocationText.value || '',
  adventureRank: adventureRank.value || ''
}))

const characterWorldBookSourceData = computed(() => {
  if (isPlayer.value) {
    return props.character || {}
  }

  // 依赖 runtimeStoryHistoryVersion 触发重算
  void (store.runtimeStoryHistoryVersion)
  const npcId = String(props.character?.id || '').trim()
  const runtimeState = typeof variableSystem.getSystemState === 'function'
    ? variableSystem.getSystemState()
    : null
  const runtimeNpc = npcId && runtimeState?.npcs?.[npcId]
    ? runtimeState.npcs[npcId]
    : null

  return runtimeNpc || props.character || {}
})

// 监听组件可见性和标签切换，确保天赋树视角正确定位
watch(() => [props.visible, currentTab.value], ([visible, tab]) => {
  if (visible && tab === 'talents') {
    nextTick(() => {
      if (!selectedTSItem.value) {
        if (talentList.value.length > 0) {
          selectTSItem(talentList.value[0], 'talent')
        } else if (skillList.value.length > 0) {
          selectTSItem(skillList.value[0], 'skill')
        }
      }
    })
  }
}, { immediate: true })

const selectedTSItem = ref(null)
const selectedTSItemType = ref('talent') // 'talent' or 'skill'

function pickFirstValue(...values) {
  for (const value of values) {
    if (value === undefined || value === null) continue
    if (typeof value === 'string') {
      const text = value.trim()
      if (!text) continue
      return text
    }
    return value
  }
  return undefined
}

function pickFirstText(...values) {
  const value = pickFirstValue(...values)
  return value === undefined ? '' : String(value).trim()
}

function normalizeCharacterDeedList(value) {
  if (Array.isArray(value)) {
    return value
      .map(item => String(item ?? '').trim())
      .filter(Boolean)
  }

  if (typeof value === 'string') {
    return value
      .split(/\r?\n|[|｜]/)
      .map(item => item.trim())
      .filter(Boolean)
  }

  return []
}

const displaySecretRecord = computed(() => {
  return pickFirstText(
    readCharacterFieldValue(props.character, getCharacterCanonicalPath('私密记录'), ['私密记录', 'secretRecords', 'secret']),
    props.character?.私密记录,
    props.character?.secretRecords,
    props.character?.secret
  )
})

const displaySexualExperience = computed(() => {
  return pickFirstText(
    readCharacterFieldValue(props.character, getCharacterCanonicalPath('性经验'), ['性经验', 'sexualExperience']),
    props.character?.性经验,
    props.character?.sexualExperience
  )
})

const displayCharacterDeeds = computed(() => {
  return normalizeCharacterDeedList(
    readCharacterFieldValue(
      props.character,
      getCharacterCanonicalPath('人物事迹'),
      ['人物事迹', 'characterDeeds', 'deeds', '经历列表']
    )
  )
})

const mergeableDeedOptions = computed(() => {
  return displayCharacterDeeds.value.map((_, index) => index + 1)
})

const displayCharacterCategory = computed(() => {
  return pickFirstText(
    readCharacterFieldValue(
      props.character,
      getCharacterCanonicalPath('人物分类'),
      ['人物分类', 'category', '在场状态', '登场状态']
    ),
    props.character?.人物分类,
    props.character?.category,
    props.character?.在场状态,
    props.character?.登场状态
  ) || '在场'
})

const displayLocationText = computed(() => {
  const locationBasePath = getCharacterCanonicalPath('location')
  const location = readCharacterObjectValue(
    props.character,
    locationBasePath,
    ['location', '位置', 'currentLocation']
  )
  if (!location || typeof location !== 'object') return '未知位置'

  const region = pickFirstText(
    readCharacterFieldValue(location, `${locationBasePath}/region`, ['region', '主疆域']),
    location.region,
    location.主疆域
  ) || '未知'
  const subRegion = pickFirstText(
    readCharacterFieldValue(location, `${locationBasePath}/subRegion`, ['subRegion', '下级区域']),
    location.subRegion,
    location.下级区域
  ) || '未知'
  const detail = pickFirstText(
    readCharacterFieldValue(location, `${locationBasePath}/detail`, ['detail', '详细位置']),
    location.detail,
    location.详细位置
  ) || '未知'
  const coordinates = readCharacterObjectValue(
    location,
    `${locationBasePath}/coordinates`,
    ['coordinates', 'coords', '坐标']
  )
  const x = Number(
    pickFirstValue(
      readCharacterFieldValue(coordinates, `${locationBasePath}/coordinates/x`, ['x']),
      coordinates?.x,
      location?.x
    )
  )
  const y = Number(
    pickFirstValue(
      readCharacterFieldValue(coordinates, `${locationBasePath}/coordinates/y`, ['y']),
      coordinates?.y,
      location?.y
    )
  )
  const coordText = Number.isFinite(x) && Number.isFinite(y)
    ? ` @(${Math.round(x)}, ${Math.round(y)})`
    : ''
  return `${region} / ${subRegion} / ${detail}${coordText}`
})

const skillTreeLevels = computed(() => {
  const allItems = [
    ...talentList.value.map(t => ({ ...t, _type: 'talent', _name: t.天赋名称 })),
    ...skillList.value.map(s => ({ ...s, _type: 'skill', _name: s.技能名称 }))
  ];
  
  const levels = [];
  let currentLevel = [];
  const pattern = [1, 2, 3, 2]; // Tree width pattern
  let pIdx = 0;
  
  for (let i = 0; i < allItems.length; i++) {
    currentLevel.push(allItems[i]);
    if (currentLevel.length === pattern[pIdx] || i === allItems.length - 1) {
      levels.push(currentLevel);
      currentLevel = [];
      pIdx = (pIdx + 1) % pattern.length;
    }
  }
  
  return levels;
});

function joinBasePath(basePath, relativePath) {
  const normalizedBase = String(basePath || '/').replace(/\/+$/, '')
  const normalizedRelative = String(relativePath || '').replace(/^\/+/, '')
  return normalizedBase ? `${normalizedBase}/${normalizedRelative}` : `/${normalizedRelative}`
}

const SKILL_ICON_PUBLIC_BASE = joinBasePath(import.meta.env.BASE_URL, 'skilltianfu')

const STEALTH_MOBILITY_SKILL_KEYWORDS = [
  '潜行', '潜伏', '潜藏', '潜踪', '隐匿', '隐身', '隐遁', '匿形', '遁形', '遁影',
  '暗影', '幽影', '影遁', '影步', '影闪', '影舞', '月影', '夜影', '黑雾', '烟幕',
  '迷踪', '迷影', '无影', '无声', '无踪', '鬼步', '鬼影', '幻步', '残影', '诡步',
  '诡行', '幽步', '幽遁', '虚化', '虚步', '灵体', '幽魂', '夜行', '潜伏者', '隐秘行动',
  '隐杀', '匿踪', '魅影', '影化', '雾化', 'stealth', 'shadow', 'cloak', 'vanish', 'ghost',
  'phaseout', 'shroud', 'stalker', 'fadeout', 'invisible'
]

const ASSASSIN_KILL_SKILL_KEYWORDS = [
  '刺客', '刺杀号', '刺杀', '绝杀', '暗杀', '暗杀号', '暗刃', '暗刺', '影刺', '影杀号',
  '袭杀', '袭刺', '背刺', '偷袭', '伏击', '夜袭', '割喉', '封喉', '断喉', '灭口',
  '索命', '取命', '瞬杀', '秒杀', '绝命', '绝命刺', '断命', '致命刺', '毒刃', '毒刺',
  '血刺', '飞刀', '暗器', '袖剑', '匕首', '短匕', '双匕', '手里剑', '苦无', '投刀',
  '投刃', '影袭', '绝影刺', '追命刺', '绝息', 'knife', 'dagger', 'assassin', 'backstab', 'ambush',
  'stab', 'execute', 'finisher', 'silentkill', 'cutthroat'
]

const MELEE_WEAPON_SKILL_KEYWORDS = [
  '剑', '剑技', '剑术', '剑法', '剑势', '剑式', '剑招', '剑舞', '剑气', '剑芒',
  '剑意', '剑心', '剑魂', '剑岚', '剑罡', '剑阵', '剑诀', '御剑', '飞剑', '拔剑',
  '拔刀斩', '居合', '居合斩', '快剑', '迅剑', '重剑', '大剑', '巨剑', '双剑', '短剑',
  '长剑', '细剑', '魔剑', '圣剑', '黑剑', '光剑', '符剑', '灵剑', '一刀流', '二刀流',
  '刀', '刀技', '刀术', '刀法', '刀势', '刀式', '刀招', '刀意', '刀气', '刀芒',
  '刀舞', '刀岚', '刀罡', '霸刀', '狂刀', '血刀', '魔刀', '太刀', '短刀', '长刀',
  '双刀', '连刀', '拔刀', '斩', '斩击', '斩杀', '横斩', '纵斩', '连斩', '二连斩',
  '三连斩', '十字斩', '月牙斩', '回旋斩', '裂空斩', '破空斩', '断空斩', '裂地斩', '断岳斩', '弧光斩',
  '燕返', '一闪', '闪斩', '刃闪', '刃舞', '刃风', '刃牙', '武技', '武艺', '武斗',
  '战技', '奥义', '秘剑', '秘刀', '流派技', '绝技', '斧', '斧技', '斧术', '斧法',
  '战斧', '巨斧', '断头斧', '锤', '锤技', '锤术', '战锤', '重锤', '大锤', '镰',
  '镰刀', '镰技', '镰术', '拳', '拳技', '拳术', '拳法', '拳斗', '掌', '掌法',
  '掌击', '爪', '爪技', '爪击', '腿技', '腿法', '踢技', '膝击', '肘击', '格斗',
  '搏击', '体术', '武斗术', '百裂拳', '碎骨拳', '铁拳', '冲拳', '崩拳', '寸拳', '裂爪',
  '斗殴', '近战', '白刃', '兵刃', '武斗家', '武者', '斗士', '剑豪', '刀客', '刃击',
  'sword', 'blade', 'slash', 'slashing', 'katana', 'saber', 'rapier', 'greatsword', 'dualblade', 'fist',
  'punch', 'kick', 'melee', 'martial', 'claw', 'axe', 'hammer', 'scythe'
]

const PIERCE_WEAPON_SKILL_KEYWORDS = [
  '枪', '枪技', '枪术', '枪法', '枪势', '枪式', '枪招', '枪意', '枪芒', '枪舞',
  '枪阵', '长枪', '短枪', '战枪', '骑枪', '龙枪', '圣枪', '魔枪', '影枪', '破军枪',
  '回马枪', '突击枪', '突刺', '刺击', '穿刺', '贯穿', '穿透', '破甲', '破盾', '穿心',
  '透骨', '矛', '矛技', '矛术', '矛法', '战矛', '长矛', '短矛', '投矛', '标枪',
  '戟', '戟技', '戟法', '方天画戟', '三叉戟', '叉击', '鱼叉', '穿云刺', '螺旋枪', '贯日枪',
  '穿杨刺', '破军刺', '夺命枪', '飞矛', '冲锋枪术', '捅刺', '枪舞术', '矛舞术', 'pierce', 'thrust',
  'impale', 'spear', 'lance', 'pike', 'halberd', 'trident', 'javelin'
]

const RANGED_WEAPON_SKILL_KEYWORDS = [
  '弓', '弓技', '弓术', '弓法', '弓势', '弓式', '箭', '箭技', '箭术', '箭法',
  '箭雨', '箭阵', '箭幕', '箭网', '箭舞', '箭矢', '连射', '散射', '速射', '齐射',
  '齐发', '贯射', '穿杨', '追踪箭', '追风箭', '破甲箭', '爆裂箭', '蓄力射击', '精准射击', '远射',
  '狙击', '狙杀', '点射', '射击', '扫射', '重射', '穿云箭', '流星箭', '多重射击', '弩',
  '弩箭', '弩炮', '重弩', '轻弩', '连弩', '火铳', '火枪', '铳击', '步枪', '手炮',
  '枪械', '炮击', '弹幕', '子弹', '飞矢', '猎杀号', '鹰眼', '百步穿杨', '弓骑', '长弓',
  '短弓', '追猎', '远程', '弹射', '暴风箭', '破魔箭', '裂空箭', 'bow', 'archery', 'arrow',
  'volley', 'barrage', 'multishot', 'ranged', 'shot', 'shoot', 'snipe', 'sniper', 'crossbow', 'bolt',
  'rifle', 'gunshot', 'marksman'
]

const SKILL_ICON_FALLBACK_FILES = [
  'fa1.png',
  'fa10.png',
  'fa11.png',
  'fa12.png',
  'fa100.png',
  'fa101.png',
  'fa102.png',
  'fa103.png',
  'fa104.png',
  'fa105.png',
  'fa106.png',
  'fa107.png',
  'fa108.png',
  'fa109.png',
  'fa110.png',
  'fa111.png',
  'fa112.png',
  'fa113.png',
  'fa114.png',
  'fa115.png',
  'fa116.png',
  'fa120.png',
  'fa1000.png',
  'fa1001.png',
  'fa1002.png',
  'fa1003.png',
  'fa1004.png',
  'fa1005.png',
  'fa1006.png',
  'fa1007.png',
  'fa1008.png',
  'fa1009.png',
  'fa1010.png',
  'fa1011.png',
  'fa1012.png',
  'fa1013.png',
  'fa1014.png',
  'fa1015.png',
  'fa1016.png',
  'fa1017.png',
  'fa1018.png',
  'fa1019.png',
  'fa1020.png',
  'fa1021.png',
  'fa1022.png',
  'fa1023.png',
  'fa1024.png',
  'fa1025.png',
  'fa1026.png',
  'fa1027.png',
  'fa1028.png',
  'fa1029.png',
  'fa1030.png',
  'fa1031.png',
  'fa1032.png',
  'fa1033.png',
  'fa1034.png',
  'fa1035.png',
  'fa1036.png',
  'fa1037.png',
  'fa1038.png',
  'fa1039.png',
  'fa1040.png',
  'fa1041.png',
  'fa1042.png',
  'fa1043.png',
  'fa1044.png',
  'fa1045.png',
  'fa1046.png',
  'fa1047.png',
  'fa1048.png',
  'fa1049.png',
  'fa1050.png',
  'fa1051.png',
  'fa1052.png',
  'fa1053.png',
  'fa1054.png',
  'fa1055.png',
  'fa1056.png',
  'fa1057.png',
  'fa1058.png',
  'fa1059.png',
  'fa1060.png',
  'fa1061.png',
  'fa1062.png',
  'fa1063.png',
  'fa1064.png',
  'fa1065.png',
  'fa1066.png',
  'fa1067.png',
  'fa1068.png',
  'fa1069.png',
  'fa1070.png',
  'fa1071.png',
  'fa1072.png',
  'fa1073.png',
  'fa1074.png',
  'fa1075.png',
  'fa1076.png',
  'fa1077.png',
  'fa1078.png',
  'fa1079.png',
  'fa1080.png'
]

const skillIconUrls = SKILL_ICON_FALLBACK_FILES
  .map(fileName => joinBasePath(import.meta.env.BASE_URL, `skilltianfu/16x16/${fileName}`))
  .filter(Boolean)

const SKILL_ICON_RULES = [
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Spells/summoning_spell.png`,
    allOf: [['亡灵', '召唤'], ['元素', '召唤'], ['契约', '召唤'], ['魔物', '召唤']],
    anyOf: ['召唤', '召来', '通灵', '唤灵', '唤兽', '唤魔', '式神', '使魔', '英灵', '契灵', '傀儡术', '魔偶', 'summon', 'summoning', 'necromancy']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Spells/teleportation_spell.png`,
    allOf: [['空间', '转移'], ['瞬', '步'], ['闪', '现']],
    anyOf: ['瞬移', '传送', '闪现', '跃迁', '位移', '折跃', '穿梭', '遁空', '相位', '空间魔法', '闪步', '瞬步', 'teleport', 'blink', 'warp', 'phase']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Spells/thorn_vine_spell.png`,
    allOf: [['荆', '棘'], ['藤', '蔓'], ['自然', '缠绕']],
    anyOf: ['荆棘', '藤蔓', '树藤', '缠绕', '根须', '自然', '木灵', '森罗', '花藤', '蔓生', 'thorn', 'vine', 'nature', 'root']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Spells/lightning_spell.png`,
    allOf: [['雷', '枪'], ['雷', '击'], ['电', '闪']],
    anyOf: ['雷', '电', '霆', '霹雳', '落雷', '雷暴', '雷鸣', '轰雷', '闪电', 'lightning', 'thunder', 'volt', 'shock']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Spells/ice_spell.png`,
    allOf: [['寒', '冰'], ['冰', '枪'], ['冰', '锥'], ['霜', '冻']],
    anyOf: ['冰', '霜', '冻', '寒', '雪', '凝结', '零度', '极寒', 'ice', 'frost', 'freeze', 'blizzard']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Spells/water_spell.png`,
    allOf: [['水', '流'], ['潮', '汐'], ['海', '浪']],
    anyOf: ['水流', '潮汐', '海浪', '激流', '浪潮', '海啸', '水枪', '水刃', '涌泉', 'water', 'tidal', 'wave', 'aqua']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Debuffs/on_fire_(burning).png`,
    anyOf: ['燃烧', '灼烧', '点燃', '焚身', 'burn', 'burning', 'ignite']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Spells/fire_spell_2.png`,
    allOf: [['火', '球'], ['炎', '爆'], ['爆', '炎'], ['烈', '焰']],
    anyOf: ['火', '炎', '焰', '灼', '燃', '熔', '爆炎', '炎爆', '赤焰', '业火', '火球', '烈火', 'fire', 'flame', 'inferno', 'blaze']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Spells/healing_spell.png`,
    allOf: [['圣', '疗'], ['神', '愈']],
    anyOf: ['治疗', '治愈', '疗愈', '愈合', '回复', '回春', '复苏', '圣疗', '医治', 'heal', 'healing', 'cure', 'recovery']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Buffs/regeneration.png`,
    anyOf: ['再生', '复原', '自愈', '生息', 'regen', 'regeneration']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Spells/mana_replenish.png`,
    anyOf: ['法力', '魔力', '回蓝', '冥想', '魔能', '蓝量', '奥术', '秘法', '魔导', 'arcane', 'mana', 'magic', 'sorcery']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Spells/divine_protection_spell.png`,
    anyOf: ['护盾', '护体', '屏障', '结界', '庇护', '守护', '神佑', '圣盾', '护佑', '壁垒', '铁壁', '金钟', 'shield', 'barrier', 'guard', 'protection']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Buffs/defense_boost.png`,
    anyOf: ['防御强化', '守势', '格挡', '招架', '御守', '坚守', '护甲强化', 'block', 'parry', 'defense']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Spells/blinding_light_spell.png`,
    allOf: [['圣', '光'], ['光', '耀'], ['神', '圣'], ['光', '明']],
    anyOf: ['圣光', '神圣', '净化', '审判', '耀光', '光耀', '光明', '辉光', '圣裁', 'holy', 'light', 'purify', 'judgement']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Debuffs/blinded.png`,
    anyOf: ['致盲', '失明', '炫目', 'blind', 'blinding']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Debuffs/cursed_(disarmed+silenced).png`,
    anyOf: ['诅咒', '厄运', '咒杀', 'curse', 'cursed', 'hex']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Buffs/glow.png`,
    anyOf: ['光环', '辉耀', '闪耀', 'aura', 'glow']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Debuffs/poisoned.png`,
    anyOf: ['中毒', '毒', '剧毒', '毒雾', '毒液', '腐毒', '蛇毒', '瘴气', 'poison', 'venom', 'toxic']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Spells/poison_dagger.png`,
    allOf: [['毒', '刃'], ['毒', '刺'], ['暗', '杀'], ['背', '刺']],
    anyOf: ASSASSIN_KILL_SKILL_KEYWORDS
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Debuffs/bleeding.png`,
    anyOf: ['流血', '割裂', '撕裂', '出血', '血刃', '血斩', 'bleed', 'bleeding', 'rend']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Debuffs/stunned.png`,
    anyOf: ['眩晕', '击晕', '震慑', '昏迷', '闷击', 'stun', 'stunned']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Debuffs/paralyzed.png`,
    anyOf: ['麻痹', '感电', '瘫痪', 'paralyze', 'paralysis']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Debuffs/silenced.png`,
    anyOf: ['沉默', '封口', '禁言', 'silence', 'silenced']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Debuffs/slowed.png`,
    anyOf: ['减速', '迟缓', '缓速', '缓行', 'slow', 'slowed']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Debuffs/confused.png`,
    anyOf: ['混乱', '迷乱', '魅惑', '惑乱', 'confuse', 'confused', 'charm']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Debuffs/sleeping.png`,
    anyOf: ['睡眠', '沉睡', '催眠', 'sleep', 'sleeping', 'hypnosis']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Debuffs/disarmed.png`,
    anyOf: ['缴械', '卸武', 'disarm', 'disarmed']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Spells/counterspell.png`,
    anyOf: ['反制', '反击', '反射', '弹反', '格反', '回击', '截击', '破招', 'counter', 'counterspell', 'riposte']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Buffs/attack_speed_boost.png`,
    anyOf: ['连击', '速射', '快剑', '迅斩', '急袭', '狂袭', '多重射击', '连射', '疾斩', 'attack speed', 'rapid', 'multi shot']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Buffs/critical_boost.png`,
    anyOf: ['暴击', '会心', '致命', '必杀', '穿杨', '爆头', 'critical', 'crit', 'fatal']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Buffs/swiftness.png`,
    anyOf: ['迅捷', '疾风', '风行', '风步', '加速', '闪避', '轻身', '神行', '疾走', '风刃', '风暴', 'swift', 'haste', 'dash', 'wind']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Buffs/magic_amplification.png`,
    anyOf: ['增幅', '强化', '赋能', '附魔', '魔化', '狂暴', '战吼', '爆发', '专注', '蓄力', '觉醒', '超载', 'amplify', 'empower', 'enchant', 'berserk']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Buffs/knockback_boost.png`,
    anyOf: ['击退', '震飞', '冲撞', 'knockback', 'bash']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Buffs/knockback_resistance.png`,
    anyOf: ['霸体', '抗击退', '稳固', '不动如山', 'tenacity', 'steadfast']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Buffs/lucky_boost.png`,
    anyOf: ['幸运', '祝福', '鸿运', 'luck', 'lucky']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Buffs/element_boost.png`,
    anyOf: ['元素强化', '属性强化', '元素附着', '元素共鸣', 'element', 'elemental']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Buffs/negative_status_resistance.png`,
    anyOf: ['净心', '抗性', '免疫', '耐性', '抗咒', 'resistance', 'immune', 'immunity']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Buffs/ghost_form_(physical_damage_immunity).png`,
    anyOf: STEALTH_MOBILITY_SKILL_KEYWORDS
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Buffs/attack_boost.png`,
    anyOf: MELEE_WEAPON_SKILL_KEYWORDS
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Spells/poison_dagger.png`,
    anyOf: PIERCE_WEAPON_SKILL_KEYWORDS
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Buffs/critical_boost.png`,
    anyOf: RANGED_WEAPON_SKILL_KEYWORDS
  }
]

function normalizeSkillKeywordText(text = '') {
  return String(text)
    .toLowerCase()
    .replace(/[\s_\-—·•:：,，.。!！?？/\\()（）[\]【】「」『』"'`~]+/g, '')
}

function matchesAnyKeyword(normalizedText, keywords = []) {
  return keywords.some(keyword => normalizedText.includes(normalizeSkillKeywordText(keyword)))
}

function matchesAllKeywordGroup(normalizedText, groups = []) {
  return groups.some(group => group.every(keyword => normalizedText.includes(normalizeSkillKeywordText(keyword))))
}

function resolveRuleBasedSkillIcon(seedName) {
  const normalizedText = normalizeSkillKeywordText(seedName)
  if (!normalizedText) return ''

  const matchedRule = SKILL_ICON_RULES.find(rule => {
    if (matchesAllKeywordGroup(normalizedText, rule.allOf)) return true
    if (matchesAnyKeyword(normalizedText, rule.anyOf)) return true
    return false
  })

  return matchedRule?.icon || ''
}

const getSeededRandomSkillIcon = (seedName) => {
  if (!skillIconUrls.length) return ''
  if (!seedName) return skillIconUrls[0]

  let hash = 0
  for (let i = 0; i < seedName.length; i++) {
    hash = seedName.charCodeAt(i) + ((hash << 5) - hash)
  }

  return skillIconUrls[Math.abs(hash) % skillIconUrls.length]
}

const getRandomSkillIcon = (seedName) => {
  return resolveRuleBasedSkillIcon(seedName) || getSeededRandomSkillIcon(seedName)
}


function selectTSItem(item, type) {
  selectedTSItem.value = item
  selectedTSItemType.value = type
  soundManager.playTabSwitch()
}

watch(() => props.character?.id, () => {
  selectedTSItem.value = null
})

// === Three.js 3D Background Logic ===
let scene, camera, renderer, starField, animationId
function createStarTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 32
  canvas.height = 32
  const ctx = canvas.getContext('2d')
  
  const gradient = ctx.createRadialGradient(16, 16, 0, 16, 16, 16)
  gradient.addColorStop(0, 'rgba(255, 255, 255, 1)')
  gradient.addColorStop(0.2, 'rgba(255, 255, 255, 0.8)')
  gradient.addColorStop(0.5, 'rgba(255, 255, 255, 0.2)')
  gradient.addColorStop(1, 'rgba(0, 0, 0, 0)')
  
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, 32, 32)
  
  return new THREE.CanvasTexture(canvas)
}


function initThreeScene() {
  if (!threeContainer.value) return

  cleanupThreeScene()

  const width = threeContainer.value.clientWidth
  const height = threeContainer.value.clientHeight

  // Scene setup
  scene = new THREE.Scene()
  // Add subtle fog for depth
  scene.fog = new THREE.FogExp2(0x050505, 0.002)

  // Camera setup
  camera = new THREE.PerspectiveCamera(60, width / height, 1, 1000)
  camera.position.z = 100
  camera.rotation.x = 0

  // Renderer setup
  const isCompactViewport = typeof window !== 'undefined' && window.matchMedia('(max-width: 900px)').matches
  renderer = new THREE.WebGLRenderer({ alpha: true, antialias: !isCompactViewport })
  renderer.setSize(width, height)
  renderer.setPixelRatio(isCompactViewport ? Math.min(window.devicePixelRatio, 1.25) : Math.min(window.devicePixelRatio, 2))
  threeContainer.value.appendChild(renderer.domElement)

  // Create Stars
  const starGeo = new THREE.BufferGeometry()
  const starCount = 6000
  const posArray = new Float32Array(starCount * 3)
  const colorArray = new Float32Array(starCount * 3)
  const color = new THREE.Color()
  
  for(let i=0; i<starCount; i++) {
    posArray[i*3] = (Math.random() - 0.5) * 600
    posArray[i*3+1] = (Math.random() - 0.5) * 600
    posArray[i*3+2] = (Math.random() - 0.5) * 600

    // 给星星随机着色：大部分偏白，带一点蓝或黄
    color.setHSL(Math.random() * 0.2 + 0.5, 0.4, Math.random() * 0.4 + 0.6)
    colorArray[i*3] = color.r
    colorArray[i*3+1] = color.g
    colorArray[i*3+2] = color.b
  }
  
  starGeo.setAttribute('position', new THREE.BufferAttribute(posArray, 3))
  starGeo.setAttribute('color', new THREE.BufferAttribute(colorArray, 3))
  
  const starMat = new THREE.PointsMaterial({
    color: 0xffffff,
    size: 1.5,
    transparent: true,
    opacity: 0.8,
    sizeAttenuation: true,
    map: createStarTexture(),
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexColors: true
  })

  starField = new THREE.Points(starGeo, starMat)
  scene.add(starField)

  animate()
  window.addEventListener('resize', onWindowResize)
}

function animate() {
  animationId = requestAnimationFrame(animate)
  if (starField) {
    // Falling stars effect
    const positions = starField.geometry.attributes.position.array
    for(let i=1; i<positions.length; i+=3) {
      positions[i] -= 0.02 // Move down (slower)
      
      // Reset if out of view (bottom)
      if (positions[i] < -300) {
        positions[i] = 300
      }
    }
    starField.geometry.attributes.position.needsUpdate = true
  }
  renderer.render(scene, camera)
}

function onWindowResize() {
  if (!camera || !renderer || !threeContainer.value) return
  const width = threeContainer.value.clientWidth
  const height = threeContainer.value.clientHeight
  
  renderer.setSize(width, height)
  camera.aspect = width / height
  camera.updateProjectionMatrix()
}

function cleanupThreeScene() {
  window.removeEventListener('resize', onWindowResize)
  if (animationId) cancelAnimationFrame(animationId)
  
  if (renderer) {
    renderer.dispose()
    if (threeContainer.value && renderer.domElement) {
      try {
        threeContainer.value.removeChild(renderer.domElement)
      } catch (e) {}
    }
  }
  
  if (starField) {
    starField.geometry.dispose()
    if (starField.material.map) starField.material.map.dispose()
    starField.material.dispose()
  }
  
  scene = null
  camera = null
  renderer = null
  starField = null
}

// Watch visibility to init/cleanup 3D scene
watch(() => props.visible, (val) => {
  if (val) {
    nextTick(() => {
      initThreeScene()
    })
  } else {
    cleanupThreeScene()
    showInteractionModal.value = false
  }
}, { immediate: true })

onUnmounted(() => {
  cleanupThreeScene()
})

function isCompositeStatDisplayValue(value) {
  if (typeof value !== 'string') return false
  return /^\s*\d+\s*\/\s*\d+\s*$/.test(value)
}

// Computed helpers
const displayAttributes = computed(() => {
  const attrs = characterAttributes.value
  const hpExcludedKeys = [hpStats.value.currentSourceKey, hpStats.value.maxSourceKey].filter(Boolean)
  const mpExcludedKeys = [mpStats.value.currentSourceKey, mpStats.value.maxSourceKey].filter(Boolean)
  const hpCandidateKeys = new Set(buildCharacterAttributeCandidates('HP', ['HP', 'hp', '生命值', '血量', '生命']))
  const hpMaxCandidateKeys = new Set(buildCharacterStatMaxCandidates('HP', ['血量最大值', '血量上限', 'HP最大值', 'HP上限', '生命值最大值', '生命值上限']))
  const mpCandidateKeys = new Set(buildCharacterAttributeCandidates('MP', ['MP', 'mp', '法力值', '魔力', '法力']))
  const mpMaxCandidateKeys = new Set(buildCharacterStatMaxCandidates('MP', ['魔力最大值', '魔力上限', 'MP最大值', 'MP上限', '法力值最大值', '法力值上限']))
  const excludeKeys = new Set([
    ...buildCharacterAttributeCandidates('好感度', ['好感度', 'favorability', 'Favorability', '好感']),
    ...buildCharacterAttributeCandidates('状态', ['状态', 'status', 'Status']),
    ...hpExcludedKeys,
    ...mpExcludedKeys,
    ...hpMaxCandidateKeys,
    ...mpMaxCandidateKeys
  ])

  const filtered = {}
  for (const key in attrs) {
    const value = attrs[key]
    const isHpCompositeField = hpCandidateKeys.has(key) && isCompositeStatDisplayValue(value)
    const isMpCompositeField = mpCandidateKeys.has(key) && isCompositeStatDisplayValue(value)

    if (!excludeKeys.has(key) && !isHpCompositeField && !isMpCompositeField) {
      filtered[key] = value
    }
  }
  return filtered
})

const chartAttributes = computed(() => {
  const all = displayAttributes.value
  const numeric = {}
  for (const key in all) {
    const val = all[key]
    if (!isNaN(parseFloat(val)) && isFinite(val)) {
      numeric[key] = parseFloat(val)
    }
  }
  return numeric
})

const maxAttrValue = computed(() => {
  const values = Object.values(chartAttributes.value)
  if (values.length === 0) return 100
  return Math.max(Math.max(...values) * 1.2, 20) // at least 20, add 20% headroom
})

// 星宿图数据计算
const constellationData = computed(() => {
  const entries = Object.entries(chartAttributes.value)
  const count = entries.length
  if (count === 0) return []
  
  const width = 600
  const height = 400
  const centerX = width / 2
  const centerY = height / 2
  const maxRadius = 110 // Leave space for labels
  
  return entries.map(([key, value], index) => {
    const angle = (Math.PI * 2 * index) / count - Math.PI / 2
    const ratio = Math.max(0.1, Number(value) / maxAttrValue.value) // Min 10%
    
    // Star position (Value based)
    const r = ratio * maxRadius
    const x = centerX + Math.cos(angle) * r
    const y = centerY + Math.sin(angle) * r
    
    // Label Position (Fixed radius)
    const labelR = maxRadius + 25
    const lx = centerX + Math.cos(angle) * labelR
    const ly = centerY + Math.sin(angle) * labelR
    
    return {
      key,
      value,
      ratio,
      angle,
      x,
      y,
      lx,
      ly,
      rotation: Math.random() * 360 // Random initial rotation for variety
    }
  })
})

const polygonPath = computed(() => {
  if (constellationData.value.length < 3) return ''
  return constellationData.value.map(p => `${p.x},${p.y}`).join(' ')
})

// 辅助：获取背景网格多边形
function getGridPolygon(scale) {
  const count = Object.keys(chartAttributes.value).length
  if (count < 3) return ''
  
  const width = 600
  const height = 400
  const centerX = width / 2
  const centerY = height / 2
  const maxRadius = 110
  const r = maxRadius * scale
  
  let points = []
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count - Math.PI / 2
    const x = centerX + Math.cos(angle) * r
    const y = centerY + Math.sin(angle) * r
    points.push(`${x},${y}`)
  }
  return points.join(' ')
}

// 辅助：获取网格射线终点
function getGridPoint(angle, scale) {
  const width = 600
  const height = 400
  const centerX = width / 2
  const centerY = height / 2
  const maxRadius = 110
  const r = maxRadius * scale
  return {
    x: centerX + Math.cos(angle) * r,
    y: centerY + Math.sin(angle) * r
  }
}

const isPlayer = computed(() => {
  return props.character.isPlayer === true || props.character.id === 'Player'
})

const hasEquipment = computed(() => {
  const equip = getCharacterEquipmentContainer()
  return Object.keys(equip).length > 0
})

const hasInventory = computed(() => {
  return readCharacterListValue(
    props.character,
    getCharacterCanonicalPath('物品列表'),
    ['物品列表', 'items', 'inventory', '背包', '物品']
  ).length > 0
})

const inventoryList = computed(() => {
  const list = readCharacterListValue(
    props.character,
    getCharacterCanonicalPath('物品列表'),
    ['物品列表', 'items', 'inventory', '背包', '物品']
  )

  const safeList = list.filter(item => item != null && (typeof item === 'string' || typeof item === 'object'))

  return safeList.map(item => {
    const normalizedItem = typeof item === 'string'
      ? { name: item, count: 1, icon: getDefaultIcon('杂物'), type: '杂物' }
      : (() => {
          const type = item.type || item.类型 || '杂物'
          let iconStr = item.icon || item.图标
          if (iconStr && typeof iconStr === 'string') iconStr = iconStr.trim()

          return {
            ...item,
            icon: iconStr || getDefaultIcon(type)
          }
        })()

    const iconValue = normalizedItem.icon || normalizedItem.图标 || getDefaultIcon(normalizedItem.type || normalizedItem.类型 || '杂物')

    return {
      ...normalizedItem,
      _iconValue: iconValue,
      _iconIsClass: isIconClass(iconValue),
      _textColor: getItemColor(normalizedItem)
    }
  })
})

const hasTalents = computed(() => {
  return readCharacterListValue(
    props.character,
    getCharacterCanonicalPath('天赋'),
    ['天赋', 'talents']
  ).length > 0
})

const talentList = computed(() => {
  const rawList = readCharacterListValue(
    props.character,
    getCharacterCanonicalPath('天赋'),
    ['天赋', 'talents']
  )

  const safeList = rawList.filter(t => t != null)

  const list = safeList.map(t => {
    if (typeof t === 'string') {
      return {
        天赋名称: t,
        天赋品质: '普通',
        天赋描述: '',
        天赋效果: ''
      }
    }
    if (typeof t !== 'object') {
      return { 天赋名称: String(t), 天赋品质: '普通', 天赋描述: '', 天赋效果: '' }
    }
    return {
      天赋名称: t.天赋名称 || t.名称 || t.name || '未知天赋',
      天赋品质: t.天赋品质 || t.品质 || t.quality || t.rarity || '普通',
      天赋描述: t.天赋描述 || t.描述 || t.description || '',
      天赋效果: t.天赋效果 || t.效果 || t.effect || ''
    }
  })
  
  return calculateTreeLayout(list)
})

function calculateTreeLayout(list) {
  if (!list.length) return []
  
  // Simple binary tree layout growing upwards
  // Index 0 is root (bottom)
  const nodes = list.map((t, i) => ({
    ...t,
    id: i,
    x: 0,
    y: 0,
    parentId: i === 0 ? null : Math.floor((i - 1) / 2)
  }))

  const levelHeight = 120
  const nodeSpacing = 140

  // Assign levels
  nodes.forEach((node, i) => {
    const depth = Math.floor(Math.log2(i + 1))
    node.level = depth
    node.y = -depth * levelHeight // Growing up (negative Y)
    
    // X position calculation
    // For a binary tree, position depends on path from root
    if (i === 0) {
      node.x = 0
    } else {
      const parent = nodes[node.parentId]
      const isLeftChild = (i % 2) !== 0
      const spread = nodeSpacing / (depth * 0.8) // Reduce spread as we go up/deeper to avoid overlap?
      // Actually standard binary tree spread: width / 2^depth
      // Let's use a simple distinct offset based on index in level
      
      // Better approach: Re-calculate X based on full tree width
      // But for dynamic list, let's just alternate left/right from parent
      const direction = isLeftChild ? -1 : 1
      // Dynamic spacing based on depth to prevent overlap
      const offset = nodeSpacing * Math.pow(0.8, depth-1)
      node.x = parent.x + (direction * offset)
    }
  })

  return nodes
}

// Dragging Logic
function startDrag(e) {
  const clientX = e.touches ? e.touches[0].clientX : e.clientX
  const clientY = e.touches ? e.touches[0].clientY : e.clientY
  panState.value.isDragging = true
  panState.value.lastX = clientX
  panState.value.lastY = clientY
}

function onDrag(e) {
  if (!panState.value.isDragging) return
  const clientX = e.touches ? e.touches[0].clientX : e.clientX
  const clientY = e.touches ? e.touches[0].clientY : e.clientY
  const dx = clientX - panState.value.lastX
  const dy = clientY - panState.value.lastY
  panState.value.x += dx
  panState.value.y += dy
  panState.value.lastX = clientX
  panState.value.lastY = clientY
}

function endDrag() {
  panState.value.isDragging = false
}

function getTalentQualityClass(talent) {
  const q = (talent.天赋品质 || '').toLowerCase()
  if (['rare', '稀有', '蓝色'].includes(q)) return 'q-rare'
  if (['epic', '史诗', '紫色'].includes(q)) return 'q-epic'
  if (['legendary', '传说', '橙色'].includes(q)) return 'q-legendary'
  return 'q-common'
}

// 技能相关计算属性
const hasSkills = computed(() => {
  return readCharacterListValue(
    props.character,
    getCharacterCanonicalPath('技能列表'),
    ['技能列表', 'skills', '技能']
  ).length > 0
})

const skillList = computed(() => {
  const rawList = readCharacterListValue(
    props.character,
    getCharacterCanonicalPath('技能列表'),
    ['技能列表', 'skills', '技能']
  )

  const safeList = rawList.filter(s => s != null)

  return safeList.map(s => {
    if (typeof s === 'string') {
      return {
        技能名称: s,
        技能类型: '主动',
        技能等级: 1,
        技能熟练度: 0,
        技能描述: '',
        技能效果: '',
        吟唱时间: '即时'
      }
    }
    if (typeof s !== 'object') {
      return { 技能名称: String(s), 技能类型: '主动', 技能等级: 1, 技能熟练度: 0, 技能描述: '', 技能效果: '', 吟唱时间: '即时' }
    }
    return {
      技能名称: s.技能名称 || s.name || s.名称 || '未知技能',
      技能类型: String(s.技能类型 ?? s.type ?? '主动'),
      技能等级: s.技能等级 || s.level || 1,
      技能熟练度: s.技能熟练度 ?? s.熟练度 ?? s.proficiency ?? 0,
      技能描述: s.技能描述 || s.description || s.描述 || '',
      技能效果: s.技能效果 || s.effect || s.效果 || '',
      吟唱时间: s.吟唱时间 || s.castTime || '即时'
    }
  })
})

function normalizeSkillProficiency(value) {
  if (value === undefined || value === null || value === '') return 0
  if (typeof value === 'number') return Math.min(100, Math.max(0, Math.round(value)))

  const matched = String(value).match(/-?\d+(?:\.\d+)?/)
  const parsed = matched ? Number(matched[0]) : 0
  if (!Number.isFinite(parsed)) return 0

  return Math.min(100, Math.max(0, Math.round(parsed)))
}

function formatSkillProficiency(value) {
  return `${normalizeSkillProficiency(value)}%`
}

function getSkillProficiencyPercent(value) {
  return normalizeSkillProficiency(value)
}

function getSkillTypeClass(skill) {
  const type = (skill.技能类型 || '').toLowerCase()
  if (['主动', 'active', '攻击'].includes(type)) return 'skill-active'
  if (['被动', 'passive', '防御'].includes(type)) return 'skill-passive'
  if (['特殊', 'special', '奥义'].includes(type)) return 'skill-special'
  return 'skill-active'
}

const favorValue = computed(() => {
  const favor = readCharacterAttributeValue(
    characterAttributes.value,
    buildCharacterAttributeCandidates('好感度', ['好感度', 'favorability', 'Favorability', '好感'])
  )
  return favor ?? props.character.favorability ?? 0
})

// HP/MP 计算属性
const hpStats = computed(() => resolveCharacterStat(characterAttributes.value, {
  attrKey: 'HP',
  currentFallbackKeys: ['HP', 'hp', '生命值', '血量', '生命'],
  maxFallbackKeys: ['血量最大值', '血量上限', 'HP最大值', 'HP上限', '生命值最大值', '生命值上限'],
  defaultMax: 100
}))

const currentHP = computed(() => hpStats.value.current)

const maxHP = computed(() => hpStats.value.max)

const hpPercent = computed(() => {
  if (maxHP.value <= 0) return 0
  return Math.min(100, Math.max(0, (currentHP.value / maxHP.value) * 100))
})

const mpStats = computed(() => resolveCharacterStat(characterAttributes.value, {
  attrKey: 'MP',
  currentFallbackKeys: ['MP', 'mp', '法力值', '魔力', '法力'],
  maxFallbackKeys: ['魔力最大值', '魔力上限', 'MP最大值', 'MP上限', '法力值最大值', '法力值上限'],
  defaultMax: 100
}))

const currentMP = computed(() => mpStats.value.current)

const maxMP = computed(() => mpStats.value.max)

const mpPercent = computed(() => {
  if (maxMP.value <= 0) return 0
  return Math.min(100, Math.max(0, (currentMP.value / maxMP.value) * 100))
})

// 角色状态（从属性中获取）
const characterStatus = computed(() => {
  const status = readCharacterAttributeValue(
    characterAttributes.value,
    buildCharacterAttributeCandidates('状态', ['状态', 'status', 'Status'])
  )
  return status ?? props.character.状态 ?? props.character.status ?? '正常'
})

// 根据状态返回样式类
function getStatusClass(status) {
  const s = String(status).toLowerCase()
  if (['正常', 'normal', '健康', 'healthy'].includes(s)) {
    return 'status-normal'
  }
  if (['受伤', 'injured', 'hurt', '轻伤', '重伤'].includes(s)) {
    return 'status-injured'
  }
  if (['中毒', 'poisoned', '虚弱', 'weak', '疲惫', 'tired'].includes(s)) {
    return 'status-debuff'
  }
  return 'status-other'
}

function getFavorabilityColor(val) {
  const v = Number(val) || 0
  if (v >= 80) return '#ec4899' // 深爱 (粉)
  if (v >= 40) return '#f472b6' // 喜欢 (浅粉)
  if (v >= 10) return '#22c55e' // 友好 (绿)
  if (v >= -10) return '#dcd3c9' // 中立 (白)
  return '#ef4444' // 厌恶 (红)
}

function getSlotIcon(slot) {
  const map = {
    weapon: 'fas fa-khanda',
    main_hand: 'fas fa-khanda',
    '武器': 'fas fa-khanda',
    '右手': 'fas fa-khanda',
    '主手': 'fas fa-khanda',
    off_hand: 'fas fa-shield-alt',
    '左手': 'fas fa-shield-alt',
    '副手': 'fas fa-shield-alt',
    head: 'fas fa-hat-wizard',
    '头部': 'fas fa-hat-wizard',
    body: 'fas fa-tshirt',
    '身体': 'fas fa-tshirt',
    neck: 'fas fa-ring',
    '饰品': 'fas fa-ring'
  }
  return map[slot] || 'fas fa-shield-alt'
}

function normalizeCharacterEquipmentDisplayItem(rawItem) {
  if (!rawItem) return null

  if (typeof rawItem === 'string') {
    return { name: rawItem, 名称: rawItem, count: 1, icon: 'fas fa-box', description: '暂无详细描述...' }
  }

  return rawItem
}

const characterEquipmentItemMap = computed(() => {
  const equipmentRootLabel = getCharacterEquipmentRootLabel('装备列表')
  const equip = pickCharacterEquipmentContainer(
    props.character?.装备列表,
    props.character?.equipment,
    props.character?.[equipmentRootLabel],
    props.character?.装备
  )

  const resolved = {}

  ;['main_hand', 'off_hand', 'head', 'body', 'neck'].forEach((slotName) => {
    const checkKeys = getCharacterEquipmentKeyCandidates(slotName)
    let rawItem = null

    for (const key of checkKeys) {
      if (equip[key]) {
        rawItem = equip[key]
        break
      }
    }

    resolved[slotName] = normalizeCharacterEquipmentDisplayItem(rawItem)
  })

  return resolved
})

function getEquipItem(slotName) {
  return characterEquipmentItemMap.value?.[slotName] || null
}

// 检测是否装备了双手武器
const hasTwoHandedWeapon = computed(() => {
  const mainHandItem = getEquipItem('main_hand')
  if (!mainHandItem) return false
  
  const type = (mainHandItem.type || mainHandItem.类型 || '').toLowerCase()
  const twoHandedTypes = ['双手武器', 'two-handed', 'two handed', '双手剑', '双手斧', '双手锤', '长柄武器', '弓', '弩', '法杖', '长枪', '步枪', '蒸汽步枪']
  
  return twoHandedTypes.some(t => type.includes(t.toLowerCase())) ||
         (mainHandItem.名称 || mainHandItem.name || '').includes('双手')
})

function getEquipName(slotName) {
  const item = getEquipItem(slotName)
  if (!item) return '未装备'
  return item.名称 || item.name || (typeof item === 'string' ? item : '未知装备')
}

function getEquipColorStyle(slotName) {
  const item = getEquipItem(slotName)
  if (!item) return { color: '#8c7356' } // 未装备颜色
  
  if (item.color || item.颜色) {
    return { color: item.color || item.颜色 }
  }
  
  // Fallback to quality color if no specific color is set
  const q = (item.quality || item.品质 || '').toLowerCase()
  if (['rare', '稀有', '蓝色'].includes(q)) return { color: '#1d4ed8' }
  if (['epic', '史诗', '紫色'].includes(q)) return { color: '#7e22ce' }
  if (['legendary', '传说', '橙色', '金色'].includes(q)) return { color: '#b45309' }
  if (['uncommon', '优秀', '绿色'].includes(q)) return { color: '#15803d' }
  
  return { color: '#3e2723' } // 普通装备颜色
}

function handleUnequipFromModal() {
  if (selectedItemSlot.value && props.character && props.character.id) {
    variableSystem.unequipItem(props.character.id, selectedItemSlot.value)
    closeItemDetail()
  }
}

function openEquipDetail(slotName) {
  const item = getEquipItem(slotName)
  if (item) {
    selectedItemSlot.value = slotName
    selectItem(item)
  }
}

function handleSlotClick(slotKey) {
  if (!props.character || !props.character.id) return
  const item = getEquipItem(slotKey)
  if (item) {
    variableSystem.unequipItem(props.character.id, slotKey)
  }
}

const inventoryCategories = [
  { id: 'all', name: '全部' },
  { id: 'weapon', name: '武器', types: ['单手武器', '双手武器', 'Main Hand', 'Off Hand', '右手', '左手', 'Weapon'] },
  { id: 'armor', name: '防具', types: ['头甲', '护甲', 'Head', 'Body', '头部', '身体', 'Armor'] },
  { id: 'accessory', name: '饰品', types: ['饰品', 'Accessory', 'Neck'] },
  { id: 'consumable', name: '消耗品', types: ['消耗品', 'Consumable'] },
  { id: 'other', name: '其他', types: [] }
]
const selectedCategory = ref('all')

const filteredInventory = computed(() => {
  if (selectedCategory.value === 'all') return inventoryList.value
  
  const cat = inventoryCategories.find(c => c.id === selectedCategory.value)
  if (!cat) return inventoryList.value
  
  if (cat.id === 'other') {
    const knownTypes = inventoryCategories.filter(c => c.id !== 'all' && c.id !== 'other').flatMap(c => c.types)
    return inventoryList.value.filter(item => !knownTypes.includes(item.type || item.类型))
  }
  
  return inventoryList.value.filter(item => cat.types.includes(item.type || item.类型))
})

const paddedFilteredInventory = computed(() => {
  return [
    ...filteredInventory.value,
    ...Array(Math.max(0, 20 - filteredInventory.value.length)).fill(null)
  ]
})

watch(
  () => props.visible,
  (visible) => {
    if (!visible) return

    const warmUp = () => {
      void characterEquipmentItemMap.value
      void paddedFilteredInventory.value
    }

    if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
      window.requestAnimationFrame(warmUp)
      return
    }

    setTimeout(warmUp, 0)
  },
  { immediate: true }
)

function handleEquipFromModal() {
  if (!selectedItem.value || !props.character || !props.character.id) return
  const item = selectedItem.value
  const rawType = item.type || item.类型 || ''
  const type = String(rawType).toLowerCase()
  let slot = null
  
  const customLabels = {
    main_hand: getCharacterEquipmentLabel('main_hand', '右手').toLowerCase(),
    off_hand: getCharacterEquipmentLabel('off_hand', '左手').toLowerCase(),
    head: getCharacterEquipmentLabel('head', '头部').toLowerCase(),
    body: getCharacterEquipmentLabel('body', '身体').toLowerCase(),
    neck: getCharacterEquipmentLabel('neck', '饰品').toLowerCase(),
  }

  if (['双手武器', 'two-handed', '双手剑', '双手斧', '双手锤', '长柄武器', '弓', '弩', '法杖', '长枪', '步枪', '蒸汽步枪'].some(t => type.includes(t.toLowerCase()))) slot = 'main_hand'
  else if ([customLabels.main_hand, '单手武器', 'main hand', 'one-handed', '右手', 'right hand'].some(t => t && type.includes(t))) slot = 'main_hand'
  else if ([customLabels.head, '头甲', 'head', 'helmet', '头部'].some(t => t && type.includes(t))) slot = 'head'
  else if ([customLabels.body, '护甲', 'body', 'armor', '身体', '胸甲'].some(t => t && type.includes(t))) slot = 'body'
  else if ([customLabels.neck, '饰品', 'accessory', 'neck', '项链', '戒指'].some(t => t && type.includes(t))) slot = 'neck'
  else if ([customLabels.off_hand, '盾牌', 'shield', 'off hand', '左手', 'left hand'].some(t => t && type.includes(t))) slot = 'off_hand'
  
  if (slot) {
    variableSystem.equipItem(props.character.id, item, slot)
    closeItemDetail()
  }
}

const selectedItem = ref(null)
const selectedItemSlot = ref(null)
const selectedItemIndex = ref(-1)
const showItemModal = ref(false)

function selectItem(item, idx = -1) {
  soundManager.playHologramOpen()
  selectedItem.value = item
  showItemModal.value = true
  
  // 如果从物品栏点击，则记录索引用于高亮
  if (idx !== -1) {
    selectedItemIndex.value = idx
    selectedItemSlot.value = null // 清除装备栏的高亮
  } else {
    // 如果从装备栏点击，selectedItemSlot 由 caller 设置，这里清除物品栏的高亮
    selectedItemIndex.value = -1
  }
}

function closeItemDetail() {
  soundManager.playHologramClose()
  showItemModal.value = false
  // 移除 selectedItemSlot.value = null，使其一直保持高亮状态
}

function getItemColor(item) {
  if (!item) return '#3e2723'; // 默认深棕色，确保在浅色底板上清晰
  if (item.color || item.颜色) return item.color || item.颜色;
  const q = (item.quality || item.品质 || '').toLowerCase();
  if (['rare', '稀有', '蓝色'].includes(q)) return '#1d4ed8'; // 加深蓝色
  if (['epic', '史诗', '紫色'].includes(q)) return '#7e22ce'; // 加深紫色
  if (['legendary', '传说', '橙色', '金色'].includes(q)) return '#b45309'; // 加深橙色/金色
  if (['uncommon', '优秀', '绿色'].includes(q)) return '#15803d'; // 加深绿色
  return '#3e2723';
}

function getDarkItemColor(item) {
  if (!item) return '#e5e7eb';
  if (item.color || item.颜色) return item.color || item.颜色;
  const q = (item.quality || item.品质 || '').toLowerCase();
  if (['rare', '稀有', '蓝色'].includes(q)) return '#60a5fa';
  if (['epic', '史诗', '紫色'].includes(q)) return '#c084fc';
  if (['legendary', '传说', '橙色', '金色'].includes(q)) return '#fbbf24';
  if (['uncommon', '优秀', '绿色'].includes(q)) return '#4ade80';
  return '#d4d4d8';
}

function getItemQualityClass(item) {
  if (!item) return ''
  const q = (item.quality || item.品质 || '').toLowerCase()
  if (['rare', '稀有', '蓝色'].includes(q)) return 'q-rare'
  if (['epic', '史诗', '紫色'].includes(q)) return 'q-epic'
  if (['legendary', '传说', '橙色'].includes(q)) return 'q-legendary'
  return 'q-common'
}

function getItemGlowStyle(item) {
  if (item.color || item.颜色) return { '--glow-color': item.color || item.颜色 }
  const q = (item.quality || item.品质 || '').toLowerCase()
  if (['rare', '稀有', '蓝色'].includes(q)) return { '--glow-color': '#3b82f6' }
  if (['epic', '史诗', '紫色'].includes(q)) return { '--glow-color': '#a855f7' }
  if (['legendary', '传说', '橙色'].includes(q)) return { '--glow-color': '#eab308' }
  return { '--glow-color': '#8c7356' } 
}

const nameStyle = computed(() => {
  const gender = characterGenderValue.value
  if (['男', '雄', 'male'].includes(gender)) {
    return { color: '#60a5fa', textShadow: '0 0 10px rgba(96, 165, 250, 0.5)' }
  }
  if (['女', '雌', 'female'].includes(gender)) {
    return { color: '#f472b6', textShadow: '0 0 10px rgba(244, 114, 182, 0.5)' }
  }
  return { color: '#fff' }
})

const genderDisplay = computed(() => {
  const g = String(characterGenderValue.value || '未知').trim().toLowerCase()
  
  if (['女', 'female', 'woman', 'girl', '雌'].includes(g)) {
    return { label: '女性', icon: 'fas fa-venus', color: '#f472b6' }
  }
  if (['男', 'male', 'man', 'boy', '雄'].includes(g)) {
    return { label: '男性', icon: 'fas fa-mars', color: '#60a5fa' }
  }
  if (['无', 'none', 'unknown'].includes(g)) {
    return { label: '未知', icon: 'fas fa-genderless', color: '#9ca3af' }
  }
  return { label: '其他', icon: 'fas fa-transgender', color: '#a78bfa' }
})

// === 种族详情相关 ===
const showRaceModal = ref(false)
const showDeedsModal = ref(false)
const showMergeDeedsModal = ref(false)
const mergeDeedsStart = ref(1)
const mergeDeedsEnd = ref(2)
const isMergingDeeds = ref(false)

const rawRaceData = computed(() => {
  const race = readCharacterFieldValue(
    props.character,
    getCharacterCanonicalPath('种族'),
    ['种族', 'race']
  )
  return race && typeof race === 'object' ? race : null
})

const displayRaceName = computed(() => {
  const race = readCharacterFieldValue(
    props.character,
    getCharacterCanonicalPath('种族'),
    ['种族', 'race']
  )
  if (!race) return '未知'
  if (typeof race === 'string') return race
  return pickFirstText(race.名称, race.name, race.label) || '未知'
})

function openRaceDetail() {
  soundManager.playHologramOpen()
  showRaceModal.value = true
}

function openDeedsModal() {
  soundManager.playHologramOpen()
  showDeedsModal.value = true
}

function closeDeedsModal() {
  soundManager.playHologramClose()
  showDeedsModal.value = false
  showMergeDeedsModal.value = false
}

async function persistCharacterDeeds(nextDeeds = [], successMessage = '人物事迹已更新') {
  if (!props.character?.id) {
    notification.error('当前角色缺少有效 ID，无法写回人物事迹')
    return false
  }

  const normalizedDeeds = nextDeeds
    .map(item => String(item || '').trim())
    .filter(Boolean)

  variableSystem.updateCharacterData(props.character.id, { 人物事迹: normalizedDeeds })
  await store.saveGame()
  soundManager.playConfirm()
  notification.success(successMessage)
  return true
}

async function editDeed(index) {
  const currentDeed = displayCharacterDeeds.value[index]
  if (currentDeed == null) return

  const nextValue = await dialog.prompt('请修改这条人物事迹：', currentDeed)
  if (nextValue == null) return

  const trimmed = String(nextValue).trim()
  if (!trimmed) {
    notification.warning('人物事迹不能为空')
    return
  }

  const nextDeeds = displayCharacterDeeds.value.slice()
  nextDeeds[index] = trimmed
  await persistCharacterDeeds(nextDeeds, '人物事迹已修改')
}

async function deleteDeed(index) {
  const currentDeed = displayCharacterDeeds.value[index]
  if (currentDeed == null) return

  const confirmed = await dialog.confirm(`确定要删除第 ${index + 1} 条人物事迹吗？`)
  if (!confirmed) return

  const nextDeeds = displayCharacterDeeds.value.filter((_, deedIndex) => deedIndex !== index)
  await persistCharacterDeeds(nextDeeds, '人物事迹已删除')
}

const mergeDeedsError = computed(() => {
  if (displayCharacterDeeds.value.length < 2) return '至少需要两条人物事迹才能进行合并总结'
  if (!mergeDeedsStart.value || !mergeDeedsEnd.value) return '请选择首个和尾个事迹'
  if (mergeDeedsStart.value >= mergeDeedsEnd.value) return '首个事迹序号必须小于尾个事迹序号'
  return ''
})

function buildDeedsMergePrompt(startIndex, endIndex) {
  const selectedDeeds = displayCharacterDeeds.value.slice(startIndex - 1, endIndex)
  const selectedText = selectedDeeds
    .map((item, index) => `${startIndex + index}. ${item}`)
    .join('\n')

  return `你是“异世界人物事迹整理员”。
你的任务是把同一名 NPC 的多条旧人物事迹合并总结为一条更精炼、更适合作为长期人物档案保留的事迹。

要求：
1. 必须保留真正重要的经历、关系变化、身份转折、长期影响事件。
2. 必须明确写出人物名“${characterName.value || '该角色'}”。
3. 输出只能是一条合并后的中文人物事迹，不要编号、不要 Markdown、不要解释。
4. 不要简单拼接原句，要提炼成一条更自然、更稳定的长期记录。
5. 如果原事迹里有重复或碎片化内容，应主动去重、压缩和整合。

当前选中的人物事迹：
${selectedText}`
}

function sanitizeMergedDeedText(text) {
  let result = String(text || '').trim()
  result = result.replace(/^\s*```(?:[\w-]+)?/i, '').replace(/```\s*$/i, '').trim()
  result = result.replace(/<\/?summary>/gi, '').trim()
  result = result.replace(/^["'“”]+|["'“”]+$/g, '').trim()
  result = result.replace(/^(人物事迹|合并事迹|总结事迹)[:：]\s*/i, '').trim()
  return result
}

function openMergeDeedsModal() {
  if (displayCharacterDeeds.value.length < 2) {
    notification.info('至少需要两条人物事迹才能合并总结')
    return
  }

  mergeDeedsStart.value = 1
  mergeDeedsEnd.value = displayCharacterDeeds.value.length
  if (mergeDeedsEnd.value <= mergeDeedsStart.value) {
    mergeDeedsEnd.value = mergeDeedsStart.value + 1
  }
  showMergeDeedsModal.value = true
  soundManager.playHologramOpen()
}

function closeMergeDeedsModal() {
  soundManager.playHologramClose()
  showMergeDeedsModal.value = false
}

function applyCharacterWorldBookDraft(draft = {}, options = {}) {
  const safeDraft = draft && typeof draft === 'object' ? draft : {}
  const sourceLabel = String(options?.sourceLabel || '').trim()
  worldBookExtractKeywordText.value = Array.isArray(safeDraft.keywords)
    ? safeDraft.keywords.join('\n')
    : ''
  worldBookExtractContent.value = String(safeDraft.content || '').trim()
  worldBookExtractToon.value = String(safeDraft.toon || '').trim()
  worldBookExtractResultSource.value = sourceLabel
}

async function scrollToWorldBookExtractContent() {
  await nextTick()
  worldBookExtractContentRef.value?.scrollIntoView?.({
    behavior: 'smooth',
    block: 'center'
  })
}

async function loadCharacterWorldBookPacks() {
  const [packs, activePackIds] = await Promise.all([
    store.getWorldInfoPacks(),
    typeof store.getCurrentWorldInfoPackIds === 'function'
      ? store.getCurrentWorldInfoPackIds()
      : Promise.resolve([])
  ])

  worldBookExtractPacks.value = Array.isArray(packs) ? packs : []

  if (!worldBookExtractPacks.value.some(pack => pack.id === worldBookExtractTargetPackId.value)) {
    const preferredPackId = (Array.isArray(activePackIds) ? activePackIds : [])
      .find(id => worldBookExtractPacks.value.some(pack => pack.id === id))

    worldBookExtractTargetPackId.value = preferredPackId || worldBookExtractPacks.value[0]?.id || ''
  }
}

function resetCharacterWorldBookExtractState() {
  worldBookExtractUseApi.value = false
  worldBookExtractApiPresetId.value = ''
  worldBookExtractPrompt.value = getDefaultNpcWorldBookExtractPrompt()
  worldBookExtractKeywordText.value = ''
  worldBookExtractContent.value = ''
  worldBookExtractToon.value = buildCharacterWorldBookToon(
    characterWorldBookSourceData.value,
    characterWorldBookSummary.value
  )
  worldBookExtractError.value = ''
  worldBookExtractResultSource.value = ''
}

function resetCharacterWorldBookExtractPrompt() {
  worldBookExtractPrompt.value = getDefaultNpcWorldBookExtractPrompt()
  notification.info('已恢复默认整理提示词')
}

async function generateCharacterWorldBookPreview() {
  if (!canExtractCharacterWorldBook.value || isGeneratingWorldBookExtractPreview.value) return

  const summary = characterWorldBookSummary.value
  const sourceData = characterWorldBookSourceData.value
  const toon = buildCharacterWorldBookToon(sourceData, summary)
  worldBookExtractToon.value = toon
  worldBookExtractError.value = ''
  isGeneratingWorldBookExtractPreview.value = true

  try {
    if (worldBookExtractUseApi.value) {
      const promptTemplate = String(worldBookExtractPrompt.value || '').trim() || getDefaultNpcWorldBookExtractPrompt()
      const promptText = renderNpcWorldBookExtractPrompt(promptTemplate, {
        npcName: summary.name,
        npcRace: summary.race,
        npcToon: toon
      })

      const apiConfig = getInteractionApiConfig(worldBookExtractApiPresetId.value)
      const response = await callAI(
        { ...apiConfig, stream: false, skipPromptBuild: true },
        [{ role: 'user', content: promptText }],
        null,
        null
      )
      const rawApiContent = String(response?.content || '').trim()
      const parsedJson = parseJSON(rawApiContent)
      const parsed = normalizeNpcWorldBookApiResult(parsedJson)

      if (!parsed.content) {
        if (!rawApiContent) {
          const responseKeys = response && typeof response === 'object' ? Object.keys(response).join(', ') : '无'
          throw new Error(`世界书提取 API 返回内容为空（模型: ${apiConfig.model || '未知'}, 响应对象字段: [${responseKeys}]）`)
        }

        applyCharacterWorldBookDraft(buildCharacterWorldBookEntryDraft({
          summary,
          characterData: sourceData,
          generatedKeywords: parsed.keywords,
          generatedContent: rawApiContent,
          method: 'api'
        }), {
          sourceLabel: 'API 原始回复回退'
        })
        await scrollToWorldBookExtractContent()
        notification.warning('API 未生成可识别正文，条目正文已改为完整 API 原始回复，结果已更新到下方正文预览')
        return
      }

      applyCharacterWorldBookDraft(buildCharacterWorldBookEntryDraft({
        summary,
        characterData: sourceData,
        generatedKeywords: parsed.keywords,
        generatedContent: parsed.content,
        method: 'api'
      }), {
        sourceLabel: 'API 完整整理结果'
      })
      await scrollToWorldBookExtractContent()
      notification.success('人物世界书预览已完成整理，结果已更新到下方正文预览')
      return
    }

    applyCharacterWorldBookDraft(buildCharacterWorldBookEntryDraft({
      summary,
      characterData: sourceData,
      method: 'local'
    }), {
      sourceLabel: '本地模板预览'
    })
    await scrollToWorldBookExtractContent()
  } catch (error) {
    const message = error?.message || '未知错误'
    worldBookExtractError.value = `API 整理失败，已回退本地模板：${message}`

    applyCharacterWorldBookDraft(buildCharacterWorldBookEntryDraft({
      summary,
      characterData: sourceData,
      method: 'local'
    }))
    notification.warning(worldBookExtractError.value)
  } finally {
    isGeneratingWorldBookExtractPreview.value = false
  }
}

function handleCharacterWorldBookActionClick() {
  if (!canExtractCharacterWorldBook.value) {
    notification.info('当前人物信息尚未准备完成，暂时无法提取到世界书')
    return
  }

  openCharacterWorldBookExtractModal()
}

async function openCharacterWorldBookExtractModal() {
  if (!canExtractCharacterWorldBook.value) {
    notification.info('当前人物信息尚未准备完成，暂时无法提取到世界书')
    return
  }

  resetCharacterWorldBookExtractState()
  await loadCharacterWorldBookPacks()
  showWorldBookExtractModal.value = true
  soundManager.playHologramOpen()
  await generateCharacterWorldBookPreview()

  if (worldBookExtractPacks.value.length === 0) {
    notification.info('当前还没有世界书，请先前往世界书设置创建或导入世界书')
  }
}

function closeCharacterWorldBookExtractModal() {
  soundManager.playHologramClose()
  showWorldBookExtractModal.value = false
}

const canConfirmCharacterWorldBookExtract = computed(() => {
  return Boolean(
    worldBookExtractTargetPackId.value &&
    normalizeCharacterWorldBookKeywords(worldBookExtractKeywordText.value).length > 0 &&
    String(worldBookExtractContent.value || '').trim() &&
    !isGeneratingWorldBookExtractPreview.value
  )
})

async function confirmCharacterWorldBookExtract() {
  if (!canConfirmCharacterWorldBookExtract.value) return

  const pack = await store.getWorldInfoPack(worldBookExtractTargetPackId.value)
  if (!pack) {
    notification.error('未找到目标世界书')
    return
  }

  const summary = characterWorldBookSummary.value
  const manualKeywords = normalizeCharacterWorldBookKeywords(worldBookExtractKeywordText.value)
  const keywords = Array.from(new Set([
    summary.name,
    summary.race,
    '人物书专用',
    ...manualKeywords
  ].filter(Boolean)))
  const content = String(worldBookExtractContent.value || '').trim()

  if (!content || keywords.length === 0) {
    notification.error('关键词和条目正文不能为空')
    return
  }

  if (!Array.isArray(pack.entries)) {
    pack.entries = []
  }

  const entryUid = `entry_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`
  pack.entries.push({
    uid: entryUid,
    comment: `${characterName.value || '未命名人物'} · 人物书`,
    keys: keywords,
    secondary_keys: [],
    exclude_key: [],
    content,
    constant: false,
    selective: false,
    order: 100,
    position: 0,
    depth: 4,
    probability: 100,
    enabled: true,
    excludeRecursion: false,
    preventRecursion: false
  })

  const savedId = await store.saveWorldInfoPack(pack)
  if (!savedId) {
    notification.error('写入世界书失败')
    return
  }

  soundManager.playConfirm()
  notification.success(`已将 ${characterName.value || '当前人物'} 提取到世界书「${pack.name || '未命名世界书'}」`)
  showWorldBookExtractModal.value = false
}

async function confirmMergeDeedsRange() {
  if (mergeDeedsError.value || isMergingDeeds.value) return
  if (!props.character?.id) {
    notification.error('当前角色缺少有效 ID，无法写回人物事迹')
    return
  }

  const promptText = await dialog.prompt(
    '请修改用于合并总结人物事迹的提示词：',
    buildDeedsMergePrompt(mergeDeedsStart.value, mergeDeedsEnd.value)
  )

  if (promptText == null) return

  const finalPrompt = String(promptText || '').trim()
  if (!finalPrompt) {
    notification.warning('提示词不能为空')
    return
  }

  isMergingDeeds.value = true
  try {
    const selectedDeeds = displayCharacterDeeds.value.slice(mergeDeedsStart.value - 1, mergeDeedsEnd.value)
    const response = await callAI(
      {
        ...store.currentApiConfig,
        stream: false,
        skipPromptBuild: true
      },
      [
        { role: 'system', content: finalPrompt },
        {
          role: 'user',
          content: `请将以下人物事迹合并总结为一条新的长期人物事迹：\n${selectedDeeds.map((item, index) => `${mergeDeedsStart.value + index}. ${item}`).join('\n')}`
        }
      ],
      null,
      null
    )

    const mergedDeed = sanitizeMergedDeedText(response?.content || response)
    if (!mergedDeed) {
      notification.warning('AI 未返回有效的人物事迹总结')
      return
    }

    const nextDeeds = [
      ...displayCharacterDeeds.value.slice(0, mergeDeedsStart.value - 1),
      mergedDeed,
      ...displayCharacterDeeds.value.slice(mergeDeedsEnd.value)
    ]

    variableSystem.updateCharacterData(props.character.id, { 人物事迹: nextDeeds })
    await store.saveGame()

    soundManager.playConfirm()
    notification.success('人物事迹已完成合并总结')
    showMergeDeedsModal.value = false
  } catch (error) {
    console.error('合并总结人物事迹失败:', error)
    notification.error(`合并总结失败：${error?.message || '未知错误'}`)
  } finally {
    isMergingDeeds.value = false
  }
}

// 种族特性计算属性
const raceTraits = computed(() => {
  const directTraits = readCharacterListValue(
    props.character,
    getCharacterCanonicalPath('种族特性'),
    ['种族特性', 'raceTraits']
  )
  if (directTraits.length > 0) {
    return directTraits.filter(t => t != null)
  }

  const nestedTraits = normalizeCharacterListValue(rawRaceData.value?.traits || rawRaceData.value?.种族特性)
  if (nestedTraits.length > 0) {
    return nestedTraits
  }

  return []
})

// 种族描述
const displayRaceDescription = computed(() => {
  return pickFirstText(
    readCharacterFieldValue(
      props.character,
      getCharacterCanonicalPath('种族描述'),
      ['种族描述', 'raceDescription']
    ),
    props.character?.种族描述,
    props.character?.raceDescription,
    rawRaceData.value?.description,
    rawRaceData.value?.描述
  )
})

// 种族效果
const displayRaceEffect = computed(() => {
  return pickFirstText(
    readCharacterFieldValue(
      props.character,
      getCharacterCanonicalPath('种族效果'),
      ['种族效果', 'raceEffect']
    ),
    props.character?.种族效果,
    props.character?.raceEffect,
    rawRaceData.value?.effect,
    rawRaceData.value?.效果
  )
})

function getTraitLabel(trait) {
  if (typeof trait === 'string') return trait
  return trait?.name || trait?.名称 || '未知特性'
}

// 获取特性样式类
function getTraitClass(trait) {
  if (!trait || typeof trait === 'string') return 'neutral'
  return trait.type || trait.类型 || 'neutral'
}

// 获取特性图标
function getTraitIcon(trait) {
  const traitType = getTraitClass(trait)
  switch (traitType) {
    case 'buff': return 'fas fa-plus'
    case 'debuff': return 'fas fa-minus'
    default: return 'fas fa-circle'
  }
}

// 判断物品名称是否过长（需要缩小显示）
function isLongItemName(item) {
  if (!item) return false
  const name = item.name || item.名称 || ''
  let visualLen = 0
  for (const ch of name) {
    visualLen += /[\u4e00-\u9fff\u3000-\u303f\uff00-\uffef]/.test(ch) ? 2 : 1
  }
  return visualLen > 12
}

// 计算卫星节点位置（环绕特性）
function getSatelliteStyle(index, total) {
  const safeTotal = total > 0 ? total : 1
  const angle = (360 / safeTotal) * index
  return {
    '--angle': `${angle}deg`
  }
}

function getDefaultIcon(type) {
  const t = (type || '').toLowerCase()
  if (t.includes('单手') || t.includes('one-handed') || t.includes('weapon') || t.includes('剑') || t.includes('刀')) return 'fas fa-khanda'
  if (t.includes('双手') || t.includes('two-handed') || t.includes('斧') || t.includes('枪')) return 'fas fa-khanda'
  if (t.includes('弓') || t.includes('弩')) return 'fas fa-bullseye'
  if (t.includes('杖') || t.includes('staff')) return 'fas fa-staff'
  if (t.includes('消耗') || t.includes('consumable') || t.includes('药') || t.includes('potion')) return 'fas fa-flask'
  if (t.includes('头') || t.includes('head') || t.includes('helm') || t.includes('帽')) return 'fas fa-helmet-safety'
  if (t.includes('甲') || t.includes('armor') || t.includes('body') || t.includes('衣') || t.includes('袍')) return 'fas fa-shirt'
  if (t.includes('饰') || t.includes('neck') || t.includes('ring') || t.includes('accessory') || t.includes('项链') || t.includes('戒')) return 'fas fa-gem'
  if (t.includes('盾') || t.includes('shield')) return 'fas fa-shield-alt'
  if (t.includes('书') || t.includes('book') || t.includes('卷')) return 'fas fa-book'
  if (t.includes('重要') || t.includes('key')) return 'fas fa-key'
  return 'fas fa-box'
}

function isIconClass(icon) {
  if (!icon) return true
  // 如果包含非 ASCII 字符 (如 Emoji)，则不是 class
  if (/[^\x00-\x7F]/.test(icon)) return false
  return icon.includes('fa-') || icon.includes('mdi-') || icon.includes(' ')
}

let longPressTimer = null
let menuOpenedByLongPress = false

function handlePortraitClick(e) {
  if (isPortraitGenerating.value) return // 生成中不响应点击
  
  if (menuOpenedByLongPress) {
    menuOpenedByLongPress = false
    return
  }

  // 如果菜单开着，左键点击关闭菜单
  if (showUploadMenu.value) {
    showUploadMenu.value = false
    return
  }

  // 没有自定义立绘时，默认图标仍然作为更换形象入口
  if (!hasCustomPortrait.value) {
    soundManager.playHologramOpen()
    showUploadMenu.value = true
    return
  }
  
  soundManager.playHologramOpen()
  showFullPortrait.value = true
}

function handlePortraitMenu(e) {
  if (isPortraitGenerating.value) return
  if (e) e.preventDefault()
  soundManager.playHologramOpen()
  showUploadMenu.value = true
}

function startLongPress(e) {
  if (isPortraitGenerating.value) return
  menuOpenedByLongPress = false
  longPressTimer = setTimeout(() => {
    menuOpenedByLongPress = true
    handlePortraitMenu(e)
  }, 500)
}

function cancelLongPress() {
  if (longPressTimer) {
    clearTimeout(longPressTimer)
    longPressTimer = null
  }
}

function endLongPress() {
  cancelLongPress()
}

function removePortrait() {
  if (props.character.id) {
    soundManager.playHologramClose()
    variableSystem.updateCharacterData(props.character.id, { portraitUrl: null })
  }
}

function triggerFileUpload() {
  fileInput.value.click()
  showUploadMenu.value = false
}

function handleFileChange(event) {
  const file = event.target.files[0]
  if (file) {
    const reader = new FileReader()
    reader.onload = async (e) => {
      if (props.character.id) {
        const dataUrl = e.target.result
        variableSystem.updateCharacterData(props.character.id, { portraitUrl: dataUrl })
        soundManager.playSuccess()

        // 保存到画廊
        const charName = props.character.姓名 || props.character.name || props.character.id
        const isPlayer = props.character.isPlayer === true || props.character.id === 'Player'
        try {
          await saveExternalImageToGallery(dataUrl, {
            category: isPlayer ? 'player' : 'character',
            characterName: charName,
            source: 'upload'
          })
        } catch (err) {
          console.warn('[CharacterDetailModal] 保存到画廊失败:', err)
        }
      }
    }
    reader.readAsDataURL(file)
  }
  // Reset input
  event.target.value = ''
}

async function triggerUrlInput() {
  showUploadMenu.value = false
  const url = await dialog.prompt('请输入图片链接 (URL):')
  if (url && props.character.id) {
    variableSystem.updateCharacterData(props.character.id, { portraitUrl: url })
    soundManager.playSuccess()

    // 保存到画廊
    const charName = props.character.姓名 || props.character.name || props.character.id
    const isPlayerChar = props.character.isPlayer === true || props.character.id === 'Player'
    try {
      await saveExternalImageToGallery(url, {
        category: isPlayerChar ? 'player' : 'character',
        characterName: charName,
        source: 'url'
      })
    } catch (err) {
      console.warn('[CharacterDetailModal] 保存到画廊失败:', err)
    }
  }
}

// === AI 画像生成 ===
const isPortraitGenerating = computed(() => {
  if (!props.character?.id) return false
  // 只有当前显示的角色与正在生成画像的角色一致时才显示生成状态
  const isCurrentCharGenerating = portraitGenCharId.value === props.character.id &&
    ['generating_prompt', 'generating_image', 'applying'].includes(portraitGenStage.value)
  return characterPortrait.isGenerating(props.character.id) || isCurrentCharGenerating
})

const portraitGenStageText = computed(() => {
  switch (portraitGenStage.value) {
    case 'generating_prompt': return '分析角色特征...'
    case 'generating_image': return '绘制画像中...'
    case 'applying': return '应用画像...'
    case 'done': return '完成'
    case 'error': return '生成失败'
    default: return ''
  }
})

const portraitGenStageIcon = computed(() => {
  switch (portraitGenStage.value) {
    case 'generating_prompt': return 'stage-prompt'
    case 'generating_image': return 'stage-image'
    case 'applying': return 'stage-apply'
    default: return ''
  }
})

async function triggerAiPortrait() {
  showUploadMenu.value = false
  if (!props.character?.id) return

  // 捕获触发时的角色ID，用于后续回调中判断是否仍为当前角色
  const triggeredCharId = props.character.id

  soundManager.playHologramOpen()
  portraitGenCharId.value = triggeredCharId
  portraitGenStage.value = 'generating_prompt'
  portraitGenDetail.value = ''

  const result = await characterPortrait.generateCharacterPortrait(
    triggeredCharId,
    props.character,
    {
      onProgress: (stage, detail) => {
        // 始终更新生成阶段状态（确保切回目标角色时能看到最新进度）
        // 但仅在 portraitGenCharId 仍为当前触发角色时更新（防止被新的生成任务覆盖）
        if (portraitGenCharId.value === triggeredCharId) {
          portraitGenStage.value = stage
          portraitGenDetail.value = detail || ''

          // 生成完成或出错时延迟清除状态
          if (stage === 'done' || stage === 'error') {
            setTimeout(() => {
              if (portraitGenCharId.value === triggeredCharId) {
                portraitGenCharId.value = ''
                portraitGenStage.value = ''
                portraitGenDetail.value = ''
              }
            }, 3000)
          }
        }
      }
    }
  )

  if (result.success) {
    soundManager.playSuccess()
  }
}

function getAgentState() {
  const interactionState = interactionModalRef.value?.getAgentState?.() || null
  const activePanelIdMap = {
    attributes: 'game.character_detail.attributes',
    inventory: 'game.character_detail.inventory',
    talents: 'game.character_detail.talents',
    equipment: 'game.character_detail.equipment',
    secrets: 'game.character_detail.secrets',
    settings: 'game.character_detail.settings'
  }

  const tabLabelMap = {
    attributes: '人物详情-能力',
    inventory: '人物详情-背包',
    talents: '人物详情-赋能',
    equipment: '人物详情-装备',
    secrets: '人物详情-秘闻',
    settings: '人物详情-设置'
  }

  let activePanelId = activePanelIdMap[currentTab.value] || 'game.character_detail.attributes'
  let activePanelLabel = tabLabelMap[currentTab.value] || '人物详情'
  const groups = [
    {
      label: '人物详情页签',
      items: tabs.map((tab) => ({ name: tab.label }))
    }
  ]

  if (showInteractionModal.value && interactionState) {
    activePanelId = interactionState.activePanelId || 'game.npc_interaction.dialog'
    activePanelLabel = interactionState.activePanelLabel || '人物互动'
    return {
      activePanelId,
      activePanelLabel,
      currentTab: currentTab.value,
      groups: Array.isArray(interactionState.groups) && interactionState.groups.length > 0
        ? interactionState.groups
        : groups
    }
  }

  if (showItemModal.value && selectedItem.value) {
    groups.push({ label: '当前物品', items: [{ name: selectedItem.value?.name || selectedItem.value?.名称 || '未命名物品' }] })
  }
  if (showRaceModal.value) {
    groups.push({ label: '当前弹窗', items: [{ name: '种族详情' }] })
  }
  if (showDeedsModal.value) {
    groups.push({ label: '当前弹窗', items: [{ name: '人物事迹' }] })
  }
  if (showMergeDeedsModal.value) {
    groups.push({ label: '当前弹窗', items: [{ name: '合并人物事迹' }] })
  }

  return {
    activePanelId,
    activePanelLabel,
    currentTab: currentTab.value,
    groups
  }
}

function switchTabForAgent(tab = 'attributes') {
  const text = String(tab || '').trim().toLowerCase()
  const tabMap = {
    attributes: 'attributes',
    attribute: 'attributes',
    能力: 'attributes',
    inventory: 'inventory',
    item: 'inventory',
    背包: 'inventory',
    talents: 'talents',
    赋能: 'talents',
    equipment: 'equipment',
    装备: 'equipment',
    secrets: 'secrets',
    秘闻: 'secrets',
    settings: 'settings',
    设置: 'settings'
  }
  currentTab.value = tabMap[text] || 'attributes'
  return `已切换到${getAgentState().activePanelLabel}。`
}

async function openInteractionModalForAgent(payload = {}) {
  if (isPlayer.value) {
    throw new Error('玩家角色不支持打开人物互动页。')
  }

  normalizeInteractionConfigInStore()
  showInteractionModal.value = true
  await nextTick()

  const modal = interactionModalRef.value
  if (!modal?.getAgentState) {
    throw new Error('人物互动弹窗尚未准备完成。')
  }

  const targetId = String(payload?.targetId || '').trim()
  if ((payload?.openChronicleRange === true || targetId === 'game.npc_interaction.chronicle_range') && modal?.openChronicleRangeModalForAgent) {
    return modal.openChronicleRangeModalForAgent()
  }

  const interactionTab = payload?.interactionTab || payload?.tab || (
    targetId === 'game.npc_interaction.logs'
      ? 'logs'
      : targetId === 'game.npc_interaction.prompts'
        ? 'prompts'
        : ''
  )

  if (interactionTab && modal?.openSettingsForAgent) {
    return modal.openSettingsForAgent({ tab: interactionTab })
  }

  return '已打开人物互动弹窗。'
}

defineExpose({
  getAgentState,
  switchTabForAgent,
  openInteractionModalForAgent
})

</script>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;500;600&family=Noto+Serif+SC:wght@300;400;500;600&display=swap');

.pixel-modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(15, 20, 30, 0.9);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 2000;
  --detail-serif-font: 'Noto Serif SC', 'Songti SC', 'STSong', serif;
  --detail-display-font: 'Cormorant Garamond', 'Noto Serif SC', serif;
  font-family: var(--detail-serif-font);
  font-weight: 400;
  image-rendering: pixelated;
}

/* Ambient FX */
.epic-ambient-fx {
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 1;
  overflow: hidden;
}
.ambient-glow {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 120%;
  height: 120%;
  transform: translate(-50%, -50%);
  background: radial-gradient(circle, rgba(212,168,83,0.15) 0%, transparent 60%);
  animation: pulseGlow 6s ease-in-out infinite alternate;
}
@keyframes pulseGlow {
  0% { opacity: 0.5; transform: translate(-50%, -50%) scale(0.9); }
  100% { opacity: 1; transform: translate(-50%, -50%) scale(1.1); }
}

.ambient-particles {
  position: absolute;
  inset: 0;
}
.particle {
  position: absolute;
  width: 3px;
  height: 3px;
  background: #f0d89a;
  border-radius: 50%;
  box-shadow: 0 0 6px 2px rgba(240,216,154,0.6);
  opacity: 0;
  animation: floatParticle 8s linear infinite;
}
.particle.p1 { left: 20%; top: 80%; animation-delay: 0s; animation-duration: 7s; }
.particle.p2 { left: 80%; top: 90%; animation-delay: 2s; animation-duration: 9s; }
.particle.p3 { left: 10%; top: 30%; animation-delay: 4s; animation-duration: 8s; }
.particle.p4 { left: 90%; top: 40%; animation-delay: 1s; animation-duration: 10s; }
.particle.p5 { left: 50%; top: 85%; animation-delay: 3s; animation-duration: 6s; }
.particle.p6 { left: 30%; top: 15%; animation-delay: 5s; animation-duration: 11s; }

@keyframes floatParticle {
  0% { transform: translateY(0) scale(0.5); opacity: 0; }
  20% { opacity: 0.8; }
  80% { opacity: 0.8; }
  100% { transform: translateY(-100px) scale(1.5); opacity: 0; }
}

.pixel-panel-container {
  display: flex;
  position: relative;
  width: 800px;
  height: 560px;
  min-height: 0;
  z-index: 2;
}

/* Epic Entrance Animation */
.epic-char-modal-enter-active {
  transition: opacity 0.5s ease;
}
.epic-char-modal-leave-active {
  transition: opacity 0.4s ease;
}
.epic-char-modal-enter-from,
.epic-char-modal-leave-to {
  opacity: 0;
}

.epic-char-modal-enter-active .pixel-panel-container {
  animation: epicEntrance 0.6s cubic-bezier(0.2, 0.8, 0.2, 1) forwards;
}
.epic-char-modal-leave-active .pixel-panel-container {
  animation: epicExit 0.4s cubic-bezier(0.4, 0, 1, 1) forwards;
}

@keyframes epicEntrance {
  0% { opacity: 0; transform: scale(0.985) translateY(14px); }
  100% { opacity: 1; transform: scale(1) translateY(0); }
}
@keyframes epicExit {
  0% { opacity: 1; transform: scale(1) translateY(0); }
  100% { opacity: 0; transform: scale(0.985) translateY(8px); }
}

/* Left Tabs */
.pixel-tabs {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: 40px;
  margin-right: -10px;
  z-index: 2; /* behind the main parchment */
}

.pixel-tab {
  position: relative;
  width: 64px;
  height: 54px;
  cursor: pointer;
  display: flex;
  justify-content: center;
  align-items: center;
  transition: all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
  padding-right: 16px;
  margin-left: -20px; /* pull them in behind the parchment slightly */
  filter: drop-shadow(-3px 4px 6px rgba(0,0,0,0.4));
  transform-origin: right center;
}

.pixel-tab:hover {
  transform: translateX(-4px) rotate(-2deg);
  filter: drop-shadow(-4px 6px 8px rgba(0,0,0,0.5));
}

.pixel-tab:active {
  transform: translateX(-2px) scale(0.98);
  transition: all 0.1s;
}

.tab-bg {
  position: absolute;
  width: 100%;
  height: 100%;
  image-rendering: pixelated;
  object-fit: fill;
  filter: sepia(0.4) saturate(0.9) brightness(0.9) hue-rotate(-5deg);
  border-radius: 8px 0 0 8px;
}

.tab-icon {
  position: relative;
  font-size: 20px;
  color: #5d4037;
  z-index: 2;
}

.tab-icon-img {
  position: relative;
  width: 20px;
  height: 20px;
  object-fit: contain;
  z-index: 2;
  image-rendering: pixelated;
  opacity: 0.8;
  transition: all 0.2s;
}

.pixel-tab.active {
  transform: translateX(-16px);
  filter: drop-shadow(-6px 6px 8px rgba(0,0,0,0.5));
  z-index: 3;
}

.pixel-tab.active .tab-bg {
  filter: sepia(0.2) saturate(1.1) brightness(1.2);
}

.pixel-tab.active .tab-icon {
  color: #3e2723;
}

.pixel-tab.active .tab-icon-img {
  opacity: 1;
  transform: scale(1.15) rotate(5deg);
  filter: drop-shadow(0 2px 4px rgba(0,0,0,0.3));
}

.tab-active-indicator {
  display: none; /* Removed the old indicator, rely on the sliding out effect and brighter background */
}

/* Main Parchment */
.pixel-parchment {
  flex: 1;
  background-color: #f1e4c3;
  background-image:
    url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)' opacity='0.08'/%3E%3C/svg%3E"),
    linear-gradient(to right, rgba(0,0,0,0.15) 0px, rgba(0,0,0,0) 20px, rgba(0,0,0,0) calc(100% - 20px), rgba(0,0,0,0.05) 100%),
    linear-gradient(to bottom, rgba(0,0,0,0.1) 0px, rgba(0,0,0,0) 20px, rgba(0,0,0,0) calc(100% - 20px), rgba(0,0,0,0.1) 100%);
  border: 1px solid #c2a878;
  border-radius: 4px 16px 16px 4px;
  box-shadow:
    inset 0 0 40px rgba(160, 120, 80, 0.15),
    inset 3px 0 10px rgba(0,0,0,0.1),
    6px 10px 20px rgba(0,0,0,0.4),
    0 0 0 6px #4a3219,
    0 0 0 8px #312111;
  padding: 30px 40px;
  position: relative;
  display: flex;
  flex-direction: column;
  min-height: 0;
  color: #3e2723;
  z-index: 1;
}

.attributes-overview-mode .pixel-header,
.attributes-overview-mode .pixel-divider {
  display: none;
}

.pixel-parchment > .fold-line-1 {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 30px;
  width: 2px;
  background: rgba(140, 100, 50, 0.15);
  box-shadow: 1px 0 2px rgba(255,255,255,0.4);
  z-index: 0;
  pointer-events: none;
}

.pixel-parchment > .fold-line-2 {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 36px;
  width: 1px;
  background: rgba(140, 100, 50, 0.1);
  box-shadow: 1px 0 1px rgba(255,255,255,0.3);
  z-index: 0;
  pointer-events: none;
}

.epic-corner-deco {
  position: absolute;
  width: 20px;
  height: 20px;
  border: 2px solid rgba(212, 168, 83, 0.8);
  z-index: 11;
  pointer-events: none;
}
.epic-corner-deco.tl { top: 4px; left: 4px; border-right: none; border-bottom: none; }
.epic-corner-deco.tr { top: 4px; right: 4px; border-left: none; border-bottom: none; border-radius: 0 12px 0 0;}
.epic-corner-deco.bl { bottom: 4px; left: 4px; border-right: none; border-top: none; }
.epic-corner-deco.br { bottom: 4px; right: 4px; border-left: none; border-top: none; border-radius: 0 0 12px 0;}

@keyframes pageFlip {
  0% {
    transform: perspective(1200px) rotateY(-8deg);
    opacity: 0.8;
  }
  40% {
    transform: perspective(1200px) rotateY(4deg) scale(0.98);
    opacity: 0.95;
    box-shadow:
      inset 0 0 60px rgba(160, 120, 80, 0.2),
      inset 3px 0 10px rgba(0,0,0,0.1),
      15px 25px 40px rgba(0,0,0,0.5),
      0 0 0 6px #4a3219,
      0 0 0 8px #312111;
  }
  100% {
    transform: perspective(1200px) rotateY(0deg);
    opacity: 1;
  }
}

/* 覆盖之前多余的定义 */
@keyframes pageFlip2 {
  0% {
    transform: perspective(1200px) rotateY(-8deg);
    opacity: 0.8;
  }
  40% {
    transform: perspective(1200px) rotateY(4deg) scale(0.98);
    opacity: 0.95;
    box-shadow:
      inset 0 0 60px rgba(160, 120, 80, 0.2),
      inset 3px 0 10px rgba(0,0,0,0.1),
      15px 25px 40px rgba(0,0,0,0.5),
      0 0 0 6px #4a3219,
      0 0 0 8px #312111;
  }
  100% {
    transform: perspective(1000px) rotateY(0deg);
    opacity: 1;
  }
}

/* Header */
.pixel-header {
  display: flex;
  gap: 60px;
  justify-content: center;
  align-items: flex-start;
  margin-bottom: 10px;
  flex-shrink: 0;
}

.portrait-section {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  position: relative;
}

.portrait-box {
  position: relative;
  width: 84px;
  height: 84px;
}

.portrait-box:hover .portrait-hover-overlay {
  opacity: 1;
}

.portrait-content-layer {
  position: absolute;
  inset: 0;
  z-index: 3;
  display: flex;
  justify-content: center;
  align-items: center;
  overflow: hidden;
}


.portrait-hover-overlay {
  position: absolute;
  inset: 0;
  background: rgba(0,0,0,0.5);
  display: flex;
  justify-content: center;
  align-items: center;
  color: white;
  opacity: 0;
  transition: opacity 0.2s;
  z-index: 5;
}

.portrait-frame-img {
  display: none;
  position: absolute;
  width: 100%;
  height: 100%;
  z-index: 2;
  image-rendering: pixelated;
  pointer-events: none; /* Let clicks pass through to content layer if needed */
}

.portrait-inner-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  image-rendering: auto !important;
  -ms-interpolation-mode: bicubic;
  backface-visibility: hidden;
  z-index: 3;
}

.portrait-inner-img.is-default-icon {
  box-sizing: border-box;
  object-fit: contain;
  padding: 0;
  filter: contrast(1.08);
}

.portrait-placeholder {
  font-size: 32px;
  color: rgba(62, 39, 35, 0.4);
  z-index: 3;
  transition: all 0.3s;
}

.portrait-inner-img.is-generating,
.portrait-placeholder.is-generating,
.attribute-portrait-img.is-generating,
.attribute-portrait-placeholder.is-generating {
  opacity: 0.3;
  filter: grayscale(80%) blur(1px);
}

.portrait-generating-overlay {
  position: absolute;
  inset: 0;
  background: rgba(15, 20, 30, 0.7);
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  color: #d8b4fe;
  z-index: 4;
  backdrop-filter: blur(2px);
}

.gen-spinner {
  font-size: 18px;
  margin-bottom: 4px;
  text-shadow: 0 0 8px rgba(168, 85, 247, 0.8);
}

.gen-text {
  font-size: 10px;
  font-weight: bold;
  text-align: center;
  line-height: 1.2;
  padding: 0 2px;
  text-shadow: 1px 1px 0 rgba(0,0,0,0.8);
  font-family: 'Noto Serif SC', serif;
}

.level-text {
  text-align: center;
  font-size: 16px;
  line-height: 1;
  font-weight: bold;
}

.stats-section {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding-top: 5px;
  align-items: center;
}

.char-name {
  font-size: 28px;
  font-weight: bold;
  letter-spacing: 2px;
  text-align: center;
  margin-bottom: 5px;
  width: 100%;
}

.stats-inner {
  display: flex;
  flex-direction: column;
  gap: 8px;
  align-items: flex-end;
  width: 100%;
}

.bar-row {
  display: flex;
  align-items: center;
  gap: 10px;
  justify-content: flex-end;
}

.bar-icon {
  width: 20px;
  height: 20px;
  image-rendering: pixelated;
}

.exp-text {
  font-size: 18px;
  font-weight: bold;
  width: 28px;
  text-align: right;
}

.bar-wrapper {
  position: relative;
  width: 256px;
  height: 24px;
}

.bar-bg-img {
  position: absolute;
  width: 100%;
  height: 100%;
  image-rendering: pixelated;
}

.bar-fill-container {
  position: absolute;
  top: 25%;
  left: 3.125%;
  width: 93.75%;
  height: 50%;
  overflow: hidden;
}

.bar-fill-img {
  display: block;
  height: 100%;
  width: 100%;
  image-rendering: pixelated;
  transition: clip-path 0.3s ease;
}

.exp-fill-img {
  display: block;
  width: 100%;
  height: 100%;
  background: linear-gradient(90deg, #f59e0b 0%, #f97316 55%, #facc15 100%);
  box-shadow: inset 0 0 6px rgba(255, 255, 255, 0.45);
  transition: clip-path 0.3s ease;
}

.bar-text {
  position: absolute;
  width: 100%;
  text-align: center;
  top: 50%;
  transform: translateY(-50%);
  font-size: 14px;
  font-weight: bold;
  color: #fff;
  text-shadow: 1px 1px 0 #000;
  z-index: 2;
}

.wealth-row {
  display: flex;
  justify-content: flex-end;
  gap: 30px;
  margin-top: 5px;
  font-size: 24px;
  font-weight: bold;
  width: 100%;
  padding-right: 10px;
}

.wealth-item {
  display: flex;
  align-items: center;
  gap: 5px;
}

.wealth-icon {
  width: 24px;
  height: 27px;
  image-rendering: pixelated;
}

.pixel-divider {
  width: 50%;
  margin: 0 auto;
  height: 2px;
  border-top: 2px dashed #8c7356;
  margin-bottom: 10px;
  opacity: 0.6;
}

.pixel-divider-line {
  width: 40%;
  margin: 10px auto;
  display: flex;
  align-items: center;
  text-align: center;
  color: #3e2723;
}

.pixel-divider-line::before,
.pixel-divider-line::after {
  content: '';
  flex: 1;
  border-bottom: 2px dashed #8c7356;
  opacity: 0.6;
}

.pixel-divider-line:not(:empty)::before {
  margin-right: .5em;
}

.pixel-divider-line:not(:empty)::after {
  margin-left: .5em;
}

.pixel-divider-text {
  font-size: 20px;
  font-weight: bold;
  letter-spacing: 2px;
}

/* Tab Content Area */
.tab-content {
  flex: 1;
  position: relative;
  display: flex;
  overflow: hidden;
  min-height: 0;
}

.tab-pane {
  width: 100%;
  height: 100%;
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow-y: auto; /* Make the whole pane scrollable */
  -webkit-overflow-scrolling: touch;
  overscroll-behavior: contain;
}

.talents-tab-pane {
  overflow: hidden;
}

/* Equipment Grid */
.equipment-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 25px 60px;
  justify-content: center;
  margin: 40px auto 0;
  width: fit-content;
}

.equip-slot-wrapper {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  cursor: pointer;
}

.equip-slot-wrapper:hover .pixel-slot {
  transform: scale(1.6) !important;
}

.slot-label {
  font-size: 14px;
  font-weight: bold;
}

.equip-name-label {
  font-size: 13px;
  font-family: 'Noto Serif SC', serif;
  font-weight: bold;
  color: #3e2723;
  max-width: 90px;
  text-align: center;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  padding: 2px 6px;
  background: rgba(253, 246, 227, 0.85);
  border: 1px solid rgba(140, 115, 86, 0.3);
  border-radius: 4px;
  box-shadow: 0 1px 2px rgba(0,0,0,0.1);
  text-shadow: 1px 1px 0 rgba(255,255,255,0.8);
  transition: all 0.2s;
}

.equip-name-label.is-selected {
  background: #3e2723;
  color: #eab308 !important;
  border-color: #eab308;
  text-shadow: 1px 1px 0 #000;
  transform: scale(1.05);
  box-shadow: 0 2px 6px rgba(0,0,0,0.4);
}

.pixel-slot {
  position: relative;
  width: 48px;
  height: 48px;
  display: flex;
  justify-content: center;
  align-items: center;
  transition: transform 0.2s;
}

.slot-bg {
  position: absolute;
  width: 100%;
  height: 100%;
  image-rendering: pixelated;
}

.slot-highlight {
  position: absolute;
  width: 56px;
  height: 56px;
  z-index: 3;
  image-rendering: pixelated;
}

.slot-item-icon {
  position: relative;
  z-index: 2;
  font-size: 24px;
  color: #3e2723;
}

/* Items Grid */
.items-container {
  display: flex;
  justify-content: center;
  gap: 20px;
  margin: 0 auto;
  align-items: center;
}

.items-grid {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  padding: 5px 20px 20px 40px;
  gap: 30px 20px;
  overflow-y: auto;
  flex: 1;
  scrollbar-width: none;
}

.custom-scrollbar {
  width: 12px;
  background: #cbb38d;
  border: 2px solid #8c7356;
  border-radius: 6px;
  position: relative;
  height: 90%;
}

.scrollbar-thumb {
  position: absolute;
  top: 10px;
  left: 1px;
  right: 1px;
  height: 30px;
  background: #3e2723;
  border-radius: 4px;
}

.custom-scrollbar-wrapper::-webkit-scrollbar {
  display: none;
}
.custom-scrollbar-wrapper {
  -ms-overflow-style: none;  /* IE and Edge */
  scrollbar-width: none;  /* Firefox */
  -webkit-overflow-scrolling: touch;
  overscroll-behavior: contain;
}

.filter-btn-large {
  position: relative;
  width: 78px;
  height: 28px;
  display: flex;
  justify-content: center;
  align-items: center;
  cursor: pointer;
  transition: transform 0.1s;
}

.filter-btn-large:hover {
  transform: translateY(-2px);
}

.filter-btn-large:active {
  transform: translateY(1px);
}

.filter-btn-bg {
  position: absolute;
  width: 100%;
  height: 100%;
  image-rendering: pixelated;
  z-index: 1;
  transition: filter 0.2s;
}

.filter-btn-bg.is-active {
  filter: brightness(1.2);
}

.filter-btn-highlight {
  position: absolute;
  width: 115%;
  height: 140%;
  image-rendering: pixelated;
  z-index: 2;
  pointer-events: none;
}

.filter-btn-text {
  position: relative;
  z-index: 3;
  font-family: 'Noto Serif SC', serif;
  font-size: 14px;
  font-weight: bold;
  color: #5d4037;
  letter-spacing: 1px;
}

.filter-btn-large.active .filter-btn-text {
  color: #fff;
  text-shadow: 1px 1px 0 #5d4037, -1px -1px 0 #5d4037, 1px -1px 0 #5d4037, -1px 1px 0 #5d4037;
}

.attributes-tab-pane {
  display: flex;
  flex-direction: column;
  gap: 15px;
  overflow: hidden;
}

.attributes-layout {
  display: flex;
  gap: 24px;
  align-items: stretch;
  flex: 1;
  min-height: 0;
}

.attribute-portrait-panel {
  width: 320px;
  min-width: 320px;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
  overflow-y: auto;
  padding-bottom: 4px;
}

.attribute-portrait-divider {
  width: 100%;
  margin-top: 0;
}

.attribute-portrait-card {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 0;
  background: transparent;
  border: none;
  box-shadow: none;
  cursor: pointer;
}

.attribute-portrait-frame {
  position: relative;
  flex: none;
  height: 320px;
  background: transparent;
  border: none;
  box-shadow: none;
  overflow: visible;
  display: flex;
  justify-content: center;
  align-items: center;
}

.attribute-portrait-frame:hover .attribute-portrait-hover-overlay {
  opacity: 1;
}

.attribute-portrait-img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  image-rendering: auto !important;
  -ms-interpolation-mode: bicubic;
  backface-visibility: hidden;
  filter: drop-shadow(0 4px 12px rgba(0,0,0,0.4));
}

.attribute-portrait-img.is-default-icon {
  box-sizing: border-box;
  padding: 34px;
  filter: drop-shadow(0 4px 12px rgba(0,0,0,0.22)) contrast(1.08);
}

.attribute-portrait-placeholder {
  font-size: 110px;
  color: rgba(62, 39, 35, 0.35);
}

.attribute-portrait-hover-overlay {
  position: absolute;
  inset: 0;
  background: rgba(15, 20, 30, 0.45);
  display: flex;
  justify-content: center;
  align-items: center;
  color: #fff;
  opacity: 0;
  transition: opacity 0.2s ease;
}

.attribute-portrait-frame .portrait-generating-overlay {
  inset: 0;
}

.attribute-portrait-exp-bar {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  width: 100%;
  margin: 0;
}

.attribute-portrait-exp-icon {
  width: 20px;
  text-align: center;
  color: #f97316;
  font-size: 18px;
  text-shadow: 1px 1px 0 rgba(0,0,0,0.3);
}

.attribute-portrait-exp-wrapper {
  position: relative;
  width: 220px;
  height: 20px;
}

.attribute-portrait-exp-bg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  image-rendering: pixelated;
}

.attribute-portrait-exp-fill-container {
  position: absolute;
  top: 25%;
  left: 3.125%;
  width: 93.75%;
  height: 50%;
  overflow: hidden;
}

.attribute-portrait-exp-fill {
  width: 100%;
  height: 100%;
  background: linear-gradient(90deg, #f59e0b 0%, #f97316 55%, #facc15 100%);
  box-shadow: inset 0 0 6px rgba(255, 255, 255, 0.45);
  transition: clip-path 0.3s ease;
}

.attribute-portrait-exp-text {
  position: absolute;
  z-index: 2;
  top: 50%;
  left: 0;
  width: 100%;
  transform: translateY(-50%);
  text-align: center;
  font-size: 13px;
  font-family: var(--detail-display-font);
  font-weight: 500;
  color: #fff;
  text-shadow: 1px 1px 0 #000;
  letter-spacing: 1px;
}

.attribute-portrait-meta {
  display: flex;
  flex-direction: column;
  gap: 8px;
  text-align: center;
}

.attribute-portrait-name {
  font-size: 28px;
  font-weight: bold;
  color: #3e2723;
  letter-spacing: 2px;
  line-height: 1.2;
}

.attribute-portrait-title {
  font-size: 15px;
  color: #8c7356;
  letter-spacing: 1px;
}

.attribute-portrait-tags {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px;
}

.attribute-meta-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  font-size: 14px;
  font-weight: bold;
  color: #5d4037;
  background: rgba(253, 246, 227, 0.88);
  border: 1px solid rgba(140, 115, 86, 0.4);
  border-radius: 999px;
  box-shadow: inset 0 0 6px rgba(140, 115, 86, 0.12);
}

.attribute-portrait-vitals {
  display: flex;
  flex-direction: column;
  gap: 10px;
  align-items: center;
  margin-top: 10px;
}

.vitals-bar-row {
  display: flex;
  align-items: center;
  gap: 10px;
  justify-content: center;
  width: 100%;
}

.vitals-icon {
  font-size: 18px;
  text-shadow: 1px 1px 0 rgba(0,0,0,0.3);
  width: 20px;
  text-align: center;
}

.vitals-bar-wrapper {
  position: relative;
  width: 220px;
  height: 20px;
}

.vitals-bar-bg {
  position: absolute;
  left: 0;
  top: 0;
  width: 100%;
  height: 100%;
  image-rendering: pixelated;
}

.vitals-bar-fill-container {
  position: absolute;
  top: 25%;
  left: 3.125%;
  width: 93.75%;
  height: 50%;
  overflow: hidden;
}

.vitals-bar-fill {
  display: block;
  height: 100%;
  width: 100%;
  image-rendering: pixelated;
  transition: clip-path 0.3s ease;
}

.vitals-bar-text {
  position: absolute;
  width: 100%;
  text-align: center;
  top: 50%;
  transform: translateY(-50%);
  font-size: 14px;
  font-family: var(--detail-display-font);
  font-weight: 500;
  color: #fff;
  text-shadow: 1px 1px 0 #000;
  z-index: 2;
  letter-spacing: 1px;
}

.vitals-wealth-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
  padding: 0 25px;
  margin-top: 5px;
}

.interaction-item {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  background: transparent;
  border: none;
  border-radius: 0;
  cursor: pointer;
  box-shadow: none;
  transition: transform 0.12s ease, filter 0.12s ease, opacity 0.12s ease;
  overflow: visible;
  padding: 0;
}

.interaction-item:hover {
  transform: scale(1.06);
  box-shadow: none;
  background: transparent;
}

.interaction-item:active {
  transform: scale(0.94);
}

.interaction-icon-image {
  width: 18px;
  height: 18px;
  image-rendering: pixelated;
  object-fit: contain;
  filter: drop-shadow(0 1px 0 rgba(255, 255, 255, 0.35));
}

.interaction-item:hover .interaction-icon-image {
  filter: drop-shadow(0 1px 0 rgba(255, 255, 255, 0.45)) brightness(1.05);
}

.interaction-placeholder {
  width: 22px;
}

.wealth-item {
  display: flex;
  align-items: center;
  gap: 6px;
  font-family: var(--detail-display-font);
  font-size: 20px;
  font-weight: 500;
  color: #3e2723;
}

.attributes-side-panel {
  flex: 1;
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 16px;
  overflow-y: auto;
  overflow-x: hidden;
  padding-right: 8px;
}

.attributes-panel,
.info-panel {
  width: 100%;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.attributes-panel {
  flex: none;
}

.info-panel {
  flex: none;
}

.pixel-divider-line--wide {
  width: 58%;
}

.attributes-showcase {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.attribute-chip-card {
  background: rgba(255, 255, 255, 0.55);
  border: 1px solid rgba(140, 115, 86, 0.2);
  border-radius: 6px;
  padding: 6px 10px;
  display: flex;
  align-items: center;
  gap: 8px;
  box-shadow: 0 2px 6px rgba(140, 115, 86, 0.08);
  transition: all 0.2s ease;
  position: relative;
  overflow: hidden;
}

.attribute-chip-card::before {
  content: '';
  position: absolute;
  left: 0;
  top: 50%;
  transform: translateY(-50%);
  height: 50%;
  width: 4px;
  border-radius: 0 4px 4px 0;
  background: var(--attr-accent, #a68c6a);
}

.attribute-chip-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 10px rgba(140, 115, 86, 0.12);
  border-color: rgba(140, 115, 86, 0.3);
  background: rgba(255, 255, 255, 0.8);
}

.attribute-chip-gem {
  display: none;
}

.attribute-chip-meta {
  flex: 1;
  display: flex;
  align-items: baseline;
  gap: 4px;
  min-width: 0;
  padding-left: 4px;
}

.attribute-chip-name {
  font-size: 14px;
  color: #5d4037;
  font-family: 'Cinzel', 'Noto Serif SC', serif;
  font-weight: bold;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.attribute-chip-code {
  font-size: 11px;
  color: var(--attr-accent, #a68c6a);
  font-family: var(--detail-display-font);
  font-weight: 500;
  letter-spacing: 0.05em;
  opacity: 0.9;
}

.attribute-chip-value {
  font-size: 20px;
  font-weight: 500;
  color: #3e2723;
  font-family: var(--detail-display-font);
  text-align: right;
  min-width: 28px;
  margin-left: auto;
}

/* 完整立绘查看 */
.full-portrait-overlay {
  z-index: 4000 !important;
  background: rgba(0, 0, 0, 0.85);
  backdrop-filter: blur(4px);
  -webkit-backdrop-filter: blur(4px);
  display: flex;
  justify-content: center;
  align-items: center;
}

.full-portrait-container {
  position: relative;
  max-width: 95vw;
  max-height: 95vh;
  display: flex;
  justify-content: center;
  align-items: center;
}

.full-portrait-img {
  max-width: 100%;
  max-height: 95vh;
  object-fit: contain;
  image-rendering: auto;
  -ms-interpolation-mode: bicubic;
  border-radius: 8px;
  box-shadow: 0 0 40px rgba(0, 0, 0, 0.5);
  border: 2px solid rgba(140, 115, 86, 0.3);
}

.full-portrait-close-btn {
  position: absolute;
  top: -20px;
  right: -20px;
  width: 40px;
  height: 40px;
  background: #2c2520;
  border: 2px solid #8c7356;
  border-radius: 50%;
  color: #d8c29d;
  display: flex;
  justify-content: center;
  align-items: center;
  font-size: 20px;
  cursor: pointer;
  z-index: 2;
  box-shadow: 0 4px 10px rgba(0,0,0,0.5);
  transition: all 0.2s ease;
}

.full-portrait-close-btn:hover {
  transform: scale(1.1) rotate(90deg);
  background: #8c7356;
  color: #fff;
  border-color: #d8c29d;
}

.full-portrait-close-btn:active {
  transform: scale(0.95) rotate(90deg);
}

@media (max-width: 768px) {
  .full-portrait-close-btn {
    top: 10px;
    right: 10px;
  }
}

/* Info Cards - 便签纸风格 */
.info-orb-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 15px 12px; /* 增加行距，给胶带留空间 */
  padding-top: 5px;
}

.info-card {
  --info-accent: #8c7356;
  position: relative;
  min-height: 80px;
  padding: 16px 10px 12px;
  text-align: center;
  /* 暖调便签纸颜色 */
  background: #fcf8e8;
  /* 淡淡的横格纹理 */
  background-image: linear-gradient(rgba(140, 115, 86, 0.05) 1px, transparent 1px);
  background-size: 100% 20px;
  border: 1px solid rgba(140, 115, 86, 0.2);
  /* 纸张阴影 */
  box-shadow: 2px 4px 6px rgba(0, 0, 0, 0.08);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  transition: transform 0.2s, box-shadow 0.2s, z-index 0s;
  /* 右下角轻微卷曲感 */
  border-bottom-right-radius: 4px 15px;
}

/* 顶部胶带装饰 */
.info-card::before {
  content: '';
  position: absolute;
  top: -8px;
  left: 50%;
  transform: translateX(-50%) rotate(-3deg);
  width: 45px;
  height: 14px;
  background: rgba(255, 255, 255, 0.65);
  box-shadow: 0 1px 2px rgba(0,0,0,0.05);
  border: 1px solid rgba(140, 115, 86, 0.1);
  z-index: 2;
  backdrop-filter: blur(2px);
}

/* 底部右侧卷角阴影 */
.info-card::after {
  content: '';
  position: absolute;
  bottom: 2px;
  right: 4px;
  width: 60%;
  height: 10px;
  background: transparent;
  box-shadow: 0 8px 10px rgba(0, 0, 0, 0.12);
  transform: skewX(-15deg) rotate(4deg);
  z-index: -1;
}

/* 稍微错落排列增加自然感 */
.info-card:nth-child(odd) {
  transform: rotate(-1.5deg);
}
.info-card:nth-child(even) {
  transform: rotate(1.5deg);
  top: 2px;
}

.info-card:hover,
.race-info-card:hover,
.race-info-card:focus-visible {
  transform: translateY(-2px) rotate(0deg) scale(1.02);
  box-shadow: 4px 8px 15px rgba(0, 0, 0, 0.12) !important;
  background: #fffdf5 !important;
  z-index: 10;
  outline: none;
}

.info-card-emblem {
  font-size: 16px;
  color: var(--info-accent);
  margin-bottom: 4px;
  opacity: 0.8;
}

.info-card-label {
  font-size: 10px;
  letter-spacing: 1px;
  color: #8c7356;
  margin-bottom: 4px;
  font-weight: bold;
}

.info-card-value {
  font-size: 18px;
  font-weight: bold;
  color: var(--info-accent, #3e2723);
  line-height: 1.2;
}

.info-card-link {
  text-decoration: underline;
  text-decoration-color: #8c7356;
  text-underline-offset: 4px;
  cursor: pointer;
}

.info-card-deco {
  display: none;
}

.info-card-race {
  --info-accent: #5d4037;
}

.info-card-class {
  --info-accent: #9a6c35;
}

@media (max-width: 900px) {
  .attributes-tab-pane {
    overflow-y: auto;
  }

  .attributes-layout {
    flex-direction: column;
    gap: 16px;
  }

  .attribute-portrait-panel {
    width: 100%;
    min-width: 0;
  }

  .attribute-portrait-card {
    padding: 0;
  }

  .attribute-portrait-frame {
    height: 320px;
    max-height: 42vh;
  }

  .attribute-portrait-placeholder {
    font-size: 84px;
  }

  .attributes-side-panel {
    overflow: visible;
    padding-right: 0;
  }

  .info-panel {
    width: 100%;
    min-width: 0;
  }
}

@media (max-width: 640px) {
  .attribute-portrait-card {
    padding: 0;
  }

  .attribute-portrait-frame {
    height: 280px;
    max-height: 34vh;
  }

  .attribute-portrait-placeholder {
    font-size: 64px;
  }

  .attribute-portrait-name {
    font-size: 22px;
    letter-spacing: 1px;
  }

  .attribute-portrait-title {
    font-size: 13px;
  }

  .attribute-portrait-tags {
    gap: 6px;
  }

  .attribute-meta-chip {
    font-size: 13px;
    padding: 4px 8px;
  }

  .attribute-portrait-vitals {
    gap: 8px;
  }

  .attribute-vital-chip {
    flex-basis: calc(50% - 8px);
    font-size: 13px;
    padding: 7px 8px;
  }

  .attribute-vital-chip.gold {
    flex-basis: 100%;
  }

  .attributes-showcase {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
  }
  
  .info-orb-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px 8px;
  }

  .attribute-chip-card {
    padding: 4px 8px;
  }
  .attribute-chip-name {
    font-size: 14px;
  }
  .attribute-chip-value {
    font-size: 18px;
  }
  .info-card {
    min-height: 60px;
    padding: 12px 6px 8px;
  }
  .info-card-value {
    font-size: 14px;
  }

  .pixel-divider-line--wide {
    width: 100%;
  }
}

/* Item Detail Modal Styles */
.dark-item-modal {
  position: absolute;
  inset: 0;
  background: rgba(0, 0, 0, 0.85);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 3000;
  backdrop-filter: blur(8px);
}

/* Modal Transition */
.dark-item-modal {
  animation: fadeInModal 0.2s ease-out;
}

@keyframes fadeInModal {
  from { opacity: 0; transform: scale(0.95); }
  to { opacity: 1; transform: scale(1); }
}


/* 嵌套的 3D 物品模态框样式 (复用 PlayerSheet 风格) */
.item-artifact-modal {
  position: fixed;
  inset: 0;
  z-index: 3000;
  background: rgba(0, 0, 0, 0.85);
  backdrop-filter: blur(8px);
  display: flex;
  justify-content: center;
  align-items: center;
  perspective: 1200px;
}

.artifact-scene {
  position: relative;
  width: 800px;
  height: 500px;
  display: flex;
  justify-content: center;
  align-items: center;
  transform-style: preserve-3d;
}

.artifact-glow {
  position: absolute;
  width: 400px;
  height: 400px;
  background: radial-gradient(circle, var(--glow-color) 0%, transparent 70%);
  opacity: 0.2;
  filter: blur(40px);
  z-index: 0;
  animation: pulseGlow 4s infinite alternate;
}

.artifact-core {
  display: flex;
  flex-direction: column;
  align-items: center;
  z-index: 10;
  transform: translateZ(50px);
}

.core-frame {
  width: 140px;
  height: 140px;
  border: 2px solid rgba(255, 255, 255, 0.3);
  background: rgba(0, 0, 0, 0.6);
  border-radius: 20px;
  display: flex;
  justify-content: center;
  align-items: center;
  position: relative;
  box-shadow: 0 0 20px rgba(0,0,0,0.5);
  margin-bottom: 20px;
  transition: all 0.3s ease;
  animation: floatArtifact 6s ease-in-out infinite;
}

.item-visual {
  font-size: 64px;
  color: #fff;
  filter: drop-shadow(0 0 10px rgba(255,255,255,0.5));
}

.emoji-icon {
  font-style: normal;
  line-height: 1;
}

.item-count-badge {
  position: absolute;
  bottom: -10px;
  right: -10px;
  background: #3d342b;
  color: #fff;
  border: 1px solid #c6a664;
  padding: 2px 8px;
  border-radius: 10px;
  font-size: 12px;
  font-weight: bold;
}

.artifact-name {
  font-family: 'Cinzel', serif;
  font-size: 18px;
  color: #fff;
  text-shadow: 0 2px 4px rgba(0,0,0,0.8);
  margin: 10px 0 0 0;
  letter-spacing: 1px;
  text-align: center;
  max-width: 220px;
  word-wrap: break-word;
  overflow-wrap: break-word;
  line-height: 1.4;
}

/* 长物品名称自适应缩小 */
.artifact-name.long-name {
  font-size: 14px;
  letter-spacing: 0.5px;
  max-width: 200px;
  line-height: 1.3;
}

.data-lines {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  display: flex;
  flex-direction: column;
  gap: 60px;
  width: 250px;
}

.data-lines.left {
  right: 60%;
  align-items: flex-end;
  text-align: right;
}

.data-lines.right {
  left: 60%;
  align-items: flex-start;
  text-align: left;
}

.line-group {
  display: flex;
  flex-direction: column;
  position: relative;
  opacity: 0;
  animation: slideLine 0.5s ease forwards;
}

.line-group.top { animation-delay: 0.1s; }
.line-group.bottom { animation-delay: 0.2s; }
.line-group.mid { animation-delay: 0.3s; }

.line-label {
  font-size: 10px;
  color: rgba(255, 255, 255, 0.5);
  letter-spacing: 1px;
  margin-bottom: 2px;
}

.line-value {
  font-size: 18px;
  color: #fff;
  font-family: 'Cinzel', serif;
}

.line-deco {
  height: 2px;
  width: 100px;
  background: linear-gradient(90deg, transparent, rgba(255,255,255,0.5), transparent);
  margin-top: 5px;
  position: relative;
}

.left .line-deco { background: linear-gradient(to left, rgba(255,255,255,0.8), transparent); }
.right .line-deco { background: linear-gradient(to right, rgba(255,255,255,0.8), transparent); }

.artifact-desc-panel {
  position: absolute;
  bottom: -40px;
  width: 60%;
  text-align: center;
  color: rgba(255, 255, 255, 0.8);
  font-family: 'Noto Serif SC', serif;
  background: linear-gradient(to right, transparent, rgba(0,0,0,0.5), transparent);
  padding: 15px;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
}

.desc-text {
  font-size: 14px;
  line-height: 1.6;
  font-style: italic;
}

@keyframes pulseGlow {
  from { opacity: 0.2; transform: scale(1); }
  to { opacity: 0.4; transform: scale(1.1); }
}

@keyframes floatArtifact {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-10px); }
}

@keyframes slideLine {
  from { opacity: 0; transform: translateX(20px); }
  to { opacity: 1; transform: translateX(0); }
}

.left .line-group { animation-name: slideLineLeft; }
@keyframes slideLineLeft {
  from { opacity: 0; transform: translateX(20px); }
  to { opacity: 1; transform: translateX(0); }
}

.right .line-group { animation-name: slideLineRight; }
@keyframes slideLineRight {
  from { opacity: 0; transform: translateX(-20px); }
  to { opacity: 1; transform: translateX(0); }
}

/* 物品详情 3D 模态框 移动端适配 */
@media (max-width: 768px) {
  .artifact-scene {
    width: 320px;
    height: 400px;
    flex-direction: column;
  }
  
  .core-frame {
    width: 80px;
    height: 80px;
  }
  
  .item-visual { font-size: 32px; }
  .artifact-name { font-size: 18px; }
  
  .data-lines {
    position: relative;
    width: 100%;
    flex-direction: row;
    justify-content: space-around;
    top: auto;
    transform: none;
    margin-top: 20px;
    gap: 10px;
  }
  
  .data-lines.left, .data-lines.right {
    left: auto; right: auto;
    text-align: center;
    align-items: center;
  }
  
  .line-deco { width: 40px; margin: 5px auto; background: rgba(255,255,255,0.3); }
  
  .artifact-desc-panel {
    bottom: -60px;
    width: 90%;
  }
  
  /* 水泡按钮移动端适配 */
  .side-action-bubble.left {
    left: 15px;
  }
  
  .side-action-bubble.right {
    right: 15px;
  }
  
  .bubble-btn {
    width: 55px;
    height: 55px;
  }
  
  .bubble-btn i {
    font-size: 18px;
  }
  
  .bubble-btn span {
    font-size: 9px;
  }
}

/* 物品详情 - 水泡动作按钮 */
.side-action-bubble {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  z-index: 100;
  animation: bubbleFloat 4s ease-in-out infinite;
}

.side-action-bubble.left {
  left: 60px;
  animation-delay: 0s;
}

.side-action-bubble.right {
  right: 60px;
  animation-delay: 2s;
}

.bubble-btn {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 80px;
  height: 80px;
  border-radius: 50%;
  background: radial-gradient(circle at 30% 30%, rgba(50, 50, 50, 0.95), rgba(15, 15, 15, 0.98));
  border: 2px solid rgba(255, 255, 255, 0.12);
  color: rgba(255, 255, 255, 0.85);
  cursor: pointer;
  gap: 4px;
  box-shadow:
    0 10px 30px rgba(0, 0, 0, 0.7),
    inset 0 3px 12px rgba(255, 255, 255, 0.08),
    inset 0 -8px 20px rgba(0, 0, 0, 0.4);
  transition: all 0.3s cubic-bezier(0.25, 0.46, 0.45, 0.94);
}

.bubble-btn i {
  font-size: 22px;
  text-shadow: 0 2px 4px rgba(0, 0, 0, 0.5);
  transition: all 0.3s ease;
}

.bubble-btn span {
  font-size: 11px;
  font-weight: bold;
  letter-spacing: 0.5px;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.5);
}

.bubble-btn:hover {
  transform: scale(1.12);
  border-color: rgba(255, 255, 255, 0.35);
  box-shadow:
    0 15px 40px rgba(0, 0, 0, 0.8),
    inset 0 3px 15px rgba(255, 255, 255, 0.15),
    0 0 25px rgba(198, 166, 100, 0.25);
}

.bubble-btn:hover i {
  color: #fff;
  transform: scale(1.15);
}

.bubble-btn:active {
  transform: scale(1.02);
}

/* 装备按钮特殊样式 */
.equip-bubble:hover {
  border-color: rgba(34, 197, 94, 0.5);
  box-shadow:
    0 15px 40px rgba(0, 0, 0, 0.8),
    inset 0 3px 15px rgba(255, 255, 255, 0.15),
    0 0 25px rgba(34, 197, 94, 0.3);
}

.equip-bubble:hover i {
  color: #22c55e;
}

/* 拆卸按钮特殊样式 */
.unequip-bubble:hover {
  border-color: rgba(239, 68, 68, 0.5);
  box-shadow:
    0 15px 40px rgba(0, 0, 0, 0.8),
    inset 0 3px 15px rgba(255, 255, 255, 0.15),
    0 0 25px rgba(239, 68, 68, 0.3);
}

.unequip-bubble:hover i {
  color: #ef4444;
}

@keyframes bubbleFloat {
  0%, 100% { transform: translateY(-50%); }
  25% { transform: translateY(-52%) translateX(3px); }
  50% { transform: translateY(-48%); }
  75% { transform: translateY(-50%) translateX(-3px); }
}

.item-effect-display {
  margin-top: 10px;
  display: flex;
  align-items: center;
  gap: 8px;
  justify-content: center;
}

.effect-label {
  background: #a855f7;
  color: #fff;
  font-size: 10px;
  padding: 2px 6px;
  border-radius: 4px;
  font-weight: bold;
}

.effect-value {
  color: #e2e8f0;
  font-size: 13px;
}

.race-sphere-modal {
  position: fixed;
  inset: 0;
  z-index: 3000;
  background: rgba(0, 0, 0, 0.9);
  backdrop-filter: blur(10px);
  display: flex;
  justify-content: center;
  align-items: center;
  perspective: 1200px;
  animation: sphereFadeIn 0.5s ease;
}

.sphere-scene {
  position: relative;
  width: 600px;
  height: 600px;
  display: flex;
  justify-content: center;
  align-items: center;
  transform-style: preserve-3d;
}

.core-sphere {
  width: 180px;
  height: 180px;
  border-radius: 50%;
  background: radial-gradient(circle at 30% 30%, rgba(255, 255, 255, 0.9), rgba(198, 166, 100, 0.8), rgba(61, 52, 43, 0.9));
  box-shadow:
    0 0 60px rgba(198, 166, 100, 0.4),
    inset 0 0 30px rgba(0, 0, 0, 0.5);
  position: relative;
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 10;
  animation: floatSphere 6s ease-in-out infinite;
}

.inner-light {
  position: absolute;
  width: 100%;
  height: 100%;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(255,255,255,0.2) 0%, transparent 70%);
  mix-blend-mode: overlay;
}

.race-title-group {
  text-align: center;
  z-index: 20;
  transform: translateZ(20px);
}

.label-tiny {
  font-size: 10px;
  letter-spacing: 2px;
  color: rgba(255, 255, 255, 0.7);
  display: block;
  margin-bottom: 2px;
}

.race-title-text {
  font-family: 'Cinzel', serif;
  font-size: 24px;
  color: #fff;
  margin: 0;
  text-shadow: 0 2px 4px rgba(0,0,0,0.5);
  font-weight: bold;
}

.orbit-ring {
  position: absolute;
  width: 400px;
  height: 400px;
  border: 1px dashed rgba(255, 255, 255, 0.15);
  border-radius: 50%;
  transform-style: preserve-3d;
  animation: rotateOrbit 30s linear infinite;
}

.satellite-node {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 0;
  height: 0;
  transform-style: preserve-3d;
  transform: rotateZ(var(--angle)) translateY(-200px);
}

.satellite-stabilizer {
  width: 100%;
  height: 100%;
  display: flex;
  justify-content: center;
  align-items: center;
  transform: rotateZ(calc(var(--angle) * -1));
}

.satellite-body {
  width: auto;
  background: rgba(20, 20, 20, 0.8);
  border: 1px solid rgba(255, 255, 255, 0.2);
  padding: 6px 12px;
  border-radius: 20px;
  display: flex;
  align-items: center;
  gap: 8px;
  color: #fff;
  white-space: nowrap;
  box-shadow: 0 4px 10px rgba(0,0,0,0.5);
  animation: counterRotate 30s linear infinite;
  transition: all 0.3s ease;
  cursor: pointer;
}

.satellite-body:hover {
  background: rgba(198, 166, 100, 0.2);
  border-color: #c6a664;
  transform: scale(1.1);
  box-shadow: 0 0 15px rgba(198, 166, 100, 0.4);
  z-index: 100;
}

.satellite-body i {
  color: #c6a664;
}

.satellite-node.buff .satellite-body i { color: #22c55e; }
.satellite-node.debuff .satellite-body i { color: #ef4444; }
.satellite-node.neutral .satellite-body i { color: #a855f7; }

.satellite-label {
  font-size: 12px;
  font-weight: bold;
}

.sphere-info-panel {
  position: absolute;
  bottom: -120px;
  width: 80%;
  text-align: center;
  color: rgba(255, 255, 255, 0.8);
  font-family: 'Noto Serif SC', serif;
  background: linear-gradient(to right, transparent, rgba(0,0,0,0.6), transparent);
  padding: 10px;
  border-top: 1px solid rgba(198, 166, 100, 0.3);
  border-bottom: 1px solid rgba(198, 166, 100, 0.3);
}

.info-content {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.race-desc {
  font-size: 14px;
  margin: 0;
  line-height: 1.6;
  text-shadow: 0 1px 2px #000;
}

.race-effect {
  font-size: 13px;
  color: #e2e8f0;
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 8px;
}

@keyframes rotateOrbit {
  from { transform: rotateZ(0deg); }
  to { transform: rotateZ(360deg); }
}

@keyframes counterRotate {
  from { transform: rotateZ(0deg); }
  to { transform: rotateZ(-360deg); }
}

@keyframes floatSphere {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-10px); }
}

@keyframes sphereFadeIn {
  from { opacity: 0; transform: scale(0.9); }
  to { opacity: 1; transform: scale(1); }
}

@media (max-width: 768px) {
  .sphere-scene {
    width: 320px;
    height: 320px;
  }

  .core-sphere {
    width: 100px;
    height: 100px;
    box-shadow: 0 0 30px rgba(198, 166, 100, 0.4), inset 0 0 15px rgba(0, 0, 0, 0.5);
  }

  .race-title-text {
    font-size: 16px;
  }

  .orbit-ring {
    width: 220px;
    height: 220px;
  }

  .satellite-node {
    transform: rotateZ(var(--angle)) translateY(-110px);
  }

  .satellite-body {
    padding: 3px 6px;
    gap: 4px;
    border-radius: 12px;
  }

  .satellite-body i {
    font-size: 12px;
  }

  .satellite-label {
    font-size: 10px;
  }

  .sphere-info-panel {
    bottom: -140px;
    width: 95%;
    padding: 10px 5px;
  }

  .race-desc {
    font-size: 12px;
  }
}

.char-modal-enter-active, .char-modal-leave-active {
  transition: opacity 0.3s;
}
.char-modal-enter-from, .char-modal-leave-to {
  opacity: 0;
}

.fade-enter-active, .fade-leave-active {
  transition: opacity 0.2s ease;
}

.fade-enter-from, .fade-leave-to {
  opacity: 0;
}

.status-normal { color: #15803d; }
.status-injured { color: #b45309; }
.status-debuff { color: #7e22ce; }
.status-other { color: #3e2723; }

.panel-thought-bubble,
.portrait-thought-bubble {
  background: #fdf6e3;
  border: 2px solid #8c7356;
  border-radius: 16px;
  padding: 10px 14px;
  width: 170px;
  font-family: 'Noto Serif SC', serif;
  font-size: 13px;
  color: #4e342e;
  pointer-events: auto;
  cursor: pointer;
  transition: width 0.3s ease, box-shadow 0.3s ease, transform 0.3s ease;
}

.panel-thought-bubble {
  position: absolute;
  top: 10px;
  right: calc(100% - 182px);
  box-shadow: -2px 4px 8px rgba(0,0,0,0.15);
  z-index: 24;
  animation: floatBubbleTL 4s ease-in-out infinite;
}

.portrait-thought-bubble {
  display: none;
}

.panel-thought-bubble.expanded,
.portrait-thought-bubble.expanded {
  width: 280px;
  z-index: 100;
}

.panel-thought-bubble::after {
  content: '';
  position: absolute;
  bottom: 20px;
  right: -14px;
  border-width: 8px 0 8px 14px;
  border-style: solid;
  border-color: transparent transparent transparent #8c7356;
}

.panel-thought-bubble::before {
  content: '';
  position: absolute;
  bottom: 22px;
  right: -10px;
  border-width: 6px 0 6px 11px;
  border-style: solid;
  border-color: transparent transparent transparent #fdf6e3;
  z-index: 1;
}

.thought-text {
  display: -webkit-box;
  -webkit-line-clamp: 5;
  -webkit-box-orient: vertical;
  overflow: hidden;
  text-overflow: ellipsis;
  line-height: 1.4;
  font-style: italic;
}

.thought-text.expanded {
  display: block;
  overflow: visible;
  text-overflow: clip;
}

@keyframes floatBubbleTL {
  0%, 100% { transform: translateY(0) rotate(-2deg); }
  50% { transform: translateY(-4px) rotate(0deg); }
}

/* Talents & Skills Book Layout */
.ts-book-container {
  display: flex;
  gap: 20px;
  flex: 1;
  height: calc(100% - 40px);
  min-height: 0;
}

.ts-list-pane {
  flex: 1;
  border-right: 2px dashed #8c7356;
  padding-right: 15px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
}

/* 技能树样式 */
.skill-tree-scroll-area {
  display: flex;
  flex-direction: column;
  align-items: center;
  overflow-y: auto;
  overflow-x: hidden;
  padding: 20px;
}

.skill-tree-canvas {
  display: flex;
  flex-direction: column-reverse; /* 自下而上 */
  align-items: center;
  gap: 40px;
  padding-bottom: 20px;
  width: 100%;
}

.skill-tree-level {
  display: flex;
  justify-content: center;
  gap: 30px;
  position: relative;
  width: 100%;
}

/* 连接线 */
.skill-tree-level:not(:first-child)::after {
  content: '';
  position: absolute;
  bottom: -25px; /* 连接到下一层 */
  left: 50%;
  transform: translateX(-50%);
  width: 2px;
  height: 10px;
  background-color: #a88f6a;
  z-index: 0;
}
.skill-tree-level:not(:last-child)::before {
  content: '';
  position: absolute;
  top: -25px; /* 连接到上一层 */
  left: 50%;
  transform: translateX(-50%);
  width: 2px;
  height: 10px;
  background-color: #a88f6a;
  z-index: 0;
}
.skill-tree-level > .skill-tree-node:not(:only-child) {
  position: relative;
}
.skill-tree-level > .skill-tree-node:not(:only-child)::before {
  content: '';
  position: absolute;
  top: -20px;
  left: 50%;
  transform: translateX(-50%);
  width: 100%; /* 横向连接线，这里简化处理，实际可能需要更精确的计算 */
  height: 2px;
  background-color: #a88f6a;
  z-index: 0;
  display: none; /* 简化版先隐藏横线，只显示垂直主干 */
}

.skill-tree-node {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  z-index: 1;
  transition: transform 0.2s, filter 0.2s;
  padding: 10px;
  border-radius: 8px;
  background: transparent;
}

.skill-tree-node:hover {
  transform: scale(1.1);
}

.skill-tree-node.active {
  background: rgba(140, 115, 86, 0.1);
  box-shadow: 0 0 15px rgba(140, 115, 86, 0.3);
}

.skill-node-icon-wrapper {
  width: 48px;
  height: 48px;
  border-radius: 50%;
  background: #2c251d; /* 深色背景，符合主题 */
  border: 2px solid #a88f6a;
  display: flex;
  justify-content: center;
  align-items: center;
  box-shadow: 0 4px 6px rgba(0,0,0,0.3);
  position: relative;
  overflow: hidden;
}

.skill-node-icon-wrapper::after {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: 50%;
  box-shadow: inset 0 0 10px rgba(0,0,0,0.8);
  pointer-events: none;
}

.skill-node-icon {
  width: 32px;
  height: 32px;
  object-fit: contain;
  image-rendering: pixelated; /* 保持像素感 */
}

.skill-node-name {
  font-size: 12px;
  color: #5d4037;
  font-weight: bold;
  text-shadow: 0 1px 0 rgba(255,255,255,0.5);
  text-align: center;
  max-width: 80px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.skill-tree-node.active .skill-node-icon-wrapper {
  border-color: #ffd700;
  box-shadow: 0 0 15px rgba(255, 215, 0, 0.5);
}
.skill-tree-node.active .skill-node-name {
  color: #8c7356;
}

.ts-section-header {
  font-size: 18px;
  font-weight: bold;
  color: #5d4037;
  border-bottom: 2px solid #a88f6a;
  padding-bottom: 4px;
  margin-bottom: 10px;
  display: flex;
  align-items: center;
  gap: 8px;
}

.ts-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.ts-list-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 12px;
  background: rgba(140, 115, 86, 0.1);
  border: 2px solid #a88f6a;
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.2s;
  position: relative;
}

.ts-list-item:hover {
  background: rgba(140, 115, 86, 0.2);
  transform: translateX(4px);
}

.ts-list-item.active {
  background: rgba(140, 115, 86, 0.25);
  border-color: #3e2723;
  box-shadow: inset 0 0 0 1px #3e2723, 2px 2px 0 rgba(140, 115, 86, 0.4);
  transform: translateX(4px);
}

.ts-list-item.active::before {
  content: '';
  position: absolute;
  left: -2px;
  top: -2px;
  bottom: -2px;
  width: 4px;
  background: #3e2723;
  border-radius: 2px 0 0 2px;
}

.ts-list-item.active::after {
  content: '▶';
  position: absolute;
  right: -18px;
  color: #3e2723;
  font-size: 16px;
  text-shadow: 1px 1px 0 rgba(255,255,255,0.5);
}

.ts-item-icon-wrapper {
  width: 28px;
  height: 28px;
  background: #e6d5b8;
  border: 1px solid #a88f6a;
  display: flex;
  justify-content: center;
  align-items: center;
  border-radius: 2px;
}

.ts-item-icon {
  font-size: 14px;
  color: #5d4037;
}

.ts-item-content {
  display: flex;
  flex: 1;
  min-width: 0;
  flex-direction: column;
  gap: 2px;
}

.ts-item-name {
  font-size: 16px;
  font-weight: bold;
  color: #3e2723;
}

.ts-item-meta {
  font-size: 12px;
  font-weight: bold;
  color: #8c7356;
}

.ts-detail-pane {
  flex: 1.2;
  display: flex;
  flex-direction: column;
  padding: 0 20px;
  overflow-y: auto;
}

.ts-detail-content {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.ts-detail-header {
  display: flex;
  align-items: flex-start;
  gap: 15px;
  margin-bottom: 15px;
  border-bottom: 2px solid #8c7356;
  padding-bottom: 12px;
}

.ts-detail-visual-icon {
  width: 64px;
  height: 64px;
  background: linear-gradient(135deg, #fdf6e3 0%, #e6d5b8 100%);
  border: 3px solid #3e2723;
  border-radius: 8px;
  display: flex;
  justify-content: center;
  align-items: center;
  font-size: 32px;
  color: #8c7356;
  box-shadow: 2px 2px 0 rgba(62, 39, 35, 0.2), inset 0 0 8px rgba(140, 115, 86, 0.3);
  flex-shrink: 0;
}

.ts-detail-header-info {
  display: flex;
  flex-direction: column;
  gap: 8px;
  flex: 1;
}

.ts-detail-title {
  font-size: 22px;
  font-weight: bold;
  color: #3e2723;
  line-height: 1.3;
  text-shadow: 1px 1px 0 rgba(255,255,255,0.5);
  word-break: break-word;
}

.ts-detail-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
}

.ts-detail-badge {
  background: #5d4037;
  color: #fdf6e3;
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 13px;
  font-weight: bold;
  white-space: nowrap;
  box-shadow: 1px 1px 0 rgba(0,0,0,0.2);
}

.ts-detail-badge.q-common { background: #8c7356; }
.ts-detail-badge.q-uncommon { background: #16a34a; }
.ts-detail-badge.q-rare { background: #2563eb; }
.ts-detail-badge.q-epic { background: #9333ea; }
.ts-detail-badge.q-legendary { background: #ca8a04; }

.ts-stat {
  font-size: 13px;
  font-weight: bold;
  color: #3e2723;
  background: rgba(140, 115, 86, 0.2);
  padding: 2px 8px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  gap: 4px;
  box-shadow: inset 0 0 4px rgba(255,255,255,0.5);
}

.ts-proficiency-panel {
  padding: 10px 12px;
  background: rgba(253, 246, 227, 0.7);
  border: 1px solid #cbb38d;
  border-radius: 6px;
  box-shadow: inset 0 0 8px rgba(140, 115, 86, 0.08);
  flex-shrink: 0;
}

.ts-proficiency-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  margin-bottom: 8px;
  color: #5d4037;
  font-size: 13px;
  font-weight: bold;
}

.ts-proficiency-header strong {
  color: #3e2723;
  font-size: 14px;
}

.ts-proficiency-track {
  width: 100%;
  height: 10px;
  background: rgba(140, 115, 86, 0.14);
  border: 1px solid #a88f6a;
  border-radius: 999px;
  overflow: hidden;
  box-shadow: inset 0 1px 3px rgba(0,0,0,0.12);
}

.ts-proficiency-fill {
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg, #d97706 0%, #f59e0b 45%, #22c55e 100%);
  transition: width 0.3s ease;
}

.ts-desc-box {
  position: relative;
  background: rgba(140, 115, 86, 0.1);
  border: 2px solid #8c7356;
  border-radius: 6px;
  padding: 15px;
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
  overflow-y: auto;
}

.ts-desc-bg-icon {
  position: absolute;
  right: -20px;
  bottom: -20px;
  font-size: 120px;
  color: rgba(140, 115, 86, 0.08);
  transform: rotate(-15deg);
  pointer-events: none;
  z-index: 0;
}

.ts-detail-desc-card {
  background: rgba(253, 246, 227, 0.5);
  border: 1px dashed rgba(140, 115, 86, 0.4);
  border-radius: 6px;
  padding: 12px;
  margin-bottom: 15px;
  flex: 1 0 auto;
  display: flex;
  flex-direction: column;
}

.ts-detail-desc-title {
  font-size: 12px;
  font-weight: bold;
  color: #8c7356;
  margin-bottom: 8px;
  display: flex;
  align-items: center;
  gap: 6px;
  text-transform: uppercase;
  letter-spacing: 1px;
}

.ts-detail-desc {
  font-family: 'Noto Serif SC', serif;
  font-size: 15px;
  line-height: 1.7;
  color: #3e2723;
  white-space: pre-wrap;
  text-shadow: 1px 1px 0 rgba(255,255,255,0.5);
  flex: 1;
}

.ts-detail-bottom-panels {
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.ts-detail-effect {
  background: linear-gradient(135deg, rgba(253, 246, 227, 0.8) 0%, rgba(230, 213, 184, 0.8) 100%);
  border: 1px solid #a88f6a;
  border-radius: 6px;
  padding: 15px 12px 12px;
  position: relative;
  box-shadow: inset 0 0 10px rgba(140, 115, 86, 0.1), 0 2px 4px rgba(0,0,0,0.05);
  flex-shrink: 0;
  margin-bottom: 2px;
}

.ts-effect-label {
  position: absolute;
  top: -10px;
  left: 12px;
  background: #5d4037;
  padding: 2px 10px;
  font-size: 12px;
  font-weight: bold;
  color: #fdf6e3;
  border: 1px solid #3e2723;
  border-radius: 4px;
  box-shadow: 1px 1px 0 rgba(0,0,0,0.2);
  letter-spacing: 1px;
}

.ts-effect-text {
  font-size: 14px;
  color: #3e2723;
  line-height: 1.6;
  font-weight: 500;
}

.ts-empty-detail {
  height: 100%;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  color: #8c7356;
  text-align: center;
  font-size: 18px;
  background: rgba(140, 115, 86, 0.05);
  border: 2px dashed #a88f6a;
  border-radius: 8px;
}

.ts-empty {
  text-align: center;
  color: #8c7356;
  padding: 20px;
}

/* Secrets & Lore Styles */
.secrets-content-wrapper {
  padding: 0 20px 20px;
  display: flex;
  flex-direction: column;
  gap: 20px;
}


/* Settings Tab Styles */
.settings-content-wrapper {
  display: flex;
  flex-direction: column;
  gap: 20px;
  padding: 10px;
}

.settings-card {
  background: rgba(140, 115, 86, 0.05);
  border: 2px solid rgba(140, 115, 86, 0.3);
  border-radius: 6px;
  padding: 20px;
  position: relative;
}

.settings-title {
  font-size: 20px;
  color: #5d4037;
  font-weight: bold;
  margin-bottom: 8px;
  display: flex;
  align-items: center;
  gap: 10px;
}

.settings-desc {
  font-size: 14px;
  color: #8c7356;
  margin-bottom: 20px;
  line-height: 1.4;
  font-family: 'Noto Serif SC', serif;
}

.status-options {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.status-option {
  display: flex;
  align-items: center;
  gap: 15px;
  padding: 12px 15px;
  background: rgba(255, 255, 255, 0.3);
  border: 2px solid #cbb38d;
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.status-option .status-icon {
  width: 32px;
  height: 32px;
  object-fit: contain;
  transition: all 0.2s ease;
  image-rendering: pixelated;
  opacity: 0.7;
}

.option-info {
  flex: 1;
}

.option-name {
  font-size: 18px;
  font-weight: bold;
  color: #3e2723;
  margin-bottom: 4px;
}

.option-desc {
  font-size: 14px;
  color: #6d4c41;
  font-family: 'Noto Serif SC', serif;
}

.status-option:hover {
  background: rgba(255, 255, 255, 0.5);
  border-color: #a88f6a;
  transform: translateY(-2px);
  box-shadow: 0 4px 6px rgba(140, 115, 86, 0.1);
}

.status-option.active {
  background: rgba(140, 115, 86, 0.1);
  border-color: #5d4037;
  border-width: 2px;
  box-shadow: inset 0 0 10px rgba(140, 115, 86, 0.2);
}

.status-option.active .status-icon {
  transform: scale(1.1);
  opacity: 1;
}

.status-option.active .option-name {
  color: #3e2723;
}

/* Dossier Card (档案卡片，带回形针/大头针效果，折角) */
.lore-dossier-card {
  position: relative;
  background: #fdf6e3;
  padding: 15px 20px;
  background-image: linear-gradient(rgba(140, 115, 86, 0.05) 1px, transparent 1px);
  background-size: 100% 20px;
  box-shadow: 3px 4px 10px rgba(0,0,0,0.1);
  clip-path: polygon(0 0, 100% 0, 100% calc(100% - 15px), calc(100% - 15px) 100%, 0 100%);
}

.lore-dossier-card::after {
  content: '';
  position: absolute;
  bottom: 0;
  right: 0;
  border-width: 15px 15px 0 0;
  border-style: solid;
  border-color: #d8c29d transparent transparent transparent;
  box-shadow: -2px -2px 2px rgba(0,0,0,0.1);
}

.dossier-pin {
  position: absolute;
  top: -8px;
  left: 50%;
  transform: translateX(-50%);
  width: 12px;
  height: 12px;
  background: radial-gradient(circle at 30% 30%, #fca5a5, #ef4444);
  border-radius: 50%;
  box-shadow: 1px 2px 3px rgba(0,0,0,0.3);
  z-index: 2;
}
.dossier-pin::after {
  content: '';
  position: absolute;
  bottom: -6px;
  left: 4px;
  width: 2px;
  height: 8px;
  background: #78716c;
  z-index: -1;
  transform: rotate(15deg);
}

.dossier-header {
  font-size: 18px;
  font-weight: bold;
  color: #5d4037;
  border-bottom: 2px dashed #cbb38d;
  padding-bottom: 5px;
  margin-bottom: 15px;
  font-family: 'Noto Serif SC', serif;
}

.dossier-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 12px 20px;
}

.dossier-item {
  display: flex;
  flex-direction: column;
}

.dossier-item-full {
  grid-column: 1 / -1;
}

.dossier-label {
  font-size: 12px;
  color: #8c7356;
  font-weight: bold;
  text-transform: uppercase;
}

.dossier-value {
  font-size: 16px;
  color: #3e2723;
  font-family: 'Noto Serif SC', serif;
  font-weight: bold;
}

/* Flex container for Ribbon cards */
.lore-section-flex {
  display: flex;
  gap: 15px;
}

/* Ribbon Card */
.lore-ribbon-card {
  flex: 1;
  position: relative;
  background: rgba(140, 115, 86, 0.1);
  border: 1px solid #cbb38d;
  padding: 20px 15px 15px;
  margin-top: 10px;
  min-height: 80px;
}

.ribbon-title {
  position: absolute;
  top: -12px;
  left: -10px;
  background: #8c7356;
  color: #fdf6e3;
  padding: 4px 15px;
  font-size: 14px;
  font-weight: bold;
  box-shadow: 2px 2px 0 rgba(0,0,0,0.2);
  display: flex;
  align-items: center;
  gap: 6px;
}

.ribbon-title::after {
  content: '';
  position: absolute;
  left: 0;
  bottom: -6px;
  border-width: 6px 10px 0 0;
  border-style: solid;
  border-color: #5d4037 transparent transparent transparent;
}

.ribbon-content {
  font-family: 'Noto Serif SC', serif;
  font-size: 14px;
  line-height: 1.6;
  color: #4e342e;
  max-height: 100px;
  overflow-y: auto;
}

.card-deco-corner {
  position: absolute;
  width: 10px;
  height: 10px;
  border: 2px solid #a88f6a;
}
.card-deco-corner.tl { top: -1px; right: -1px; border-bottom: none; border-left: none; }
.card-deco-corner.br { bottom: -1px; left: -1px; border-top: none; border-right: none; }

/* Scroll Card */
.lore-scroll-card {
  position: relative;
  margin-top: 5px;
  filter: drop-shadow(0 4px 6px rgba(0,0,0,0.15));
}

.scroll-top, .scroll-bottom {
  height: 16px;
  background: #cbb38d;
  border: 2px solid #8c7356;
  border-radius: 8px;
  position: relative;
  z-index: 2;
  background-image: linear-gradient(to right, #a88f6a 0%, #d8c29d 10%, #d8c29d 90%, #a88f6a 100%);
}

.scroll-body {
  background: #f4e9d8;
  border-left: 2px solid #8c7356;
  border-right: 2px solid #8c7356;
  margin: -4px 10px;
  padding: 15px 20px;
  position: relative;
  z-index: 1;
}

.scroll-title {
  font-size: 18px;
  font-weight: bold;
  color: #5d4037;
  margin-bottom: 8px;
  display: flex;
  align-items: center;
  gap: 8px;
  font-family: 'Noto Serif SC', serif;
}

.scroll-title.secret-title {
  color: #991b1b;
  text-shadow: 1px 1px 0 rgba(255,255,255,0.6);
  margin-bottom: 12px;
}

.scroll-text {
  font-family: 'Noto Serif SC', serif;
  font-size: 15px;
  line-height: 1.7;
  color: #3e2723;
  text-indent: 2em;
}

.secret-record-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
  margin-top: 10px;
}

.secret-record-item {
  display: flex;
  flex-direction: column;
  background: linear-gradient(135deg, rgba(253, 246, 227, 0.6) 0%, rgba(255, 235, 235, 0.4) 100%);
  border: 1px solid rgba(239, 68, 68, 0.15);
  border-radius: 6px;
  padding: 12px 15px;
  box-shadow: inset 0 0 10px rgba(239, 68, 68, 0.02), 0 2px 4px rgba(0,0,0,0.02);
  transition: all 0.2s ease;
}

.secret-record-item:hover {
  transform: translateY(-1px);
  box-shadow: inset 0 0 10px rgba(239, 68, 68, 0.05), 0 3px 6px rgba(0,0,0,0.05);
  border-color: rgba(239, 68, 68, 0.3);
}

.secret-record-label {
  display: flex;
  align-items: center;
  gap: 8px;
  color: #991b1b;
  font-size: 14px;
  font-weight: bold;
  margin-bottom: 8px;
  border-bottom: 1px dashed rgba(239, 68, 68, 0.2);
  padding-bottom: 6px;
}

.secret-text {
  color: #7f1d1d;
  font-size: 14px;
  line-height: 1.6;
  text-indent: 0;
  font-family: 'Noto Serif SC', serif;
  background: transparent;
  padding: 0;
}


.worldbook-extract-modal {
  width: min(840px, 94vw);
  max-height: 88vh;
  overflow-y: auto;
  background-color: #f4ecd8;
  background-image: url('data:image/svg+xml;utf8,<svg width="100" height="100" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><filter id="noise"><feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="4" stitchTiles="stitch"/></filter><rect width="100" height="100" filter="url(%23noise)" opacity="0.08"/></svg>');
  border: 2px solid #a68a64;
  border-radius: 4px;
  box-shadow: inset 0 0 60px rgba(140, 115, 86, 0.15), 0 10px 30px rgba(0, 0, 0, 0.5);
  padding: 0;
  position: relative;
  font-family: 'Noto Serif SC', serif;
}

.worldbook-extract-modal-surface {
  position: relative;
  min-height: 100%;
  padding: 30px;
  box-sizing: border-box;
}

.worldbook-extract-modal-surface::before {
  content: '';
  position: absolute;
  top: 6px; left: 6px; right: 6px; bottom: 6px;
  border: 1px solid rgba(166, 138, 100, 0.4);
  pointer-events: none;
  border-radius: 2px;
}
.worldbook-extract-modal::-webkit-scrollbar {
  width: 8px;
}
.worldbook-extract-modal::-webkit-scrollbar-track {
  background: rgba(140, 115, 86, 0.05);
  border-radius: 4px;
}
.worldbook-extract-modal::-webkit-scrollbar-thumb {
  background: rgba(140, 115, 86, 0.3);
  border-radius: 4px;
}
.worldbook-extract-modal::-webkit-scrollbar-thumb:hover {
  background: rgba(140, 115, 86, 0.5);
}

.worldbook-extract-form {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.worldbook-extract-field {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.worldbook-extract-field-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.worldbook-extract-field label {
  font-size: 15px;
  color: #5d4037;
  font-weight: bold;
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 2px;
  letter-spacing: 0.5px;
}

.worldbook-extract-icon-btn {
  width: 34px;
  height: 34px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 1px solid rgba(166, 138, 100, 0.55);
  border-radius: 2px;
  background: rgba(240, 230, 210, 0.55);
  color: #6d4c41;
  cursor: pointer;
  transition: all 0.2s ease;
  flex-shrink: 0;
}

.worldbook-extract-icon-btn:hover {
  background: rgba(245, 235, 215, 0.88);
  border-color: rgba(140, 115, 86, 0.75);
  color: #4e342e;
}

.worldbook-extract-icon-btn:active {
  transform: translateY(1px);
}

.worldbook-extract-icon-btn:focus-visible {
  outline: 2px solid rgba(166, 138, 100, 0.35);
  outline-offset: 2px;
}
.worldbook-extract-field label i {
  color: #a68a64;
  font-size: 16px;
}
.custom-wb-select {
  background-color: rgba(240, 230, 210, 0.6) !important;
  border: 1px solid #a68a64 !important;
  border-radius: 2px !important;
  padding: 10px 12px !important;
  font-family: 'Noto Serif SC', serif !important;
  color: #4e342e !important;
  font-weight: bold !important;
  font-size: 15px !important;
  transition: all 0.2s ease !important;
  cursor: pointer !important;
  box-shadow: inset 2px 2px 5px rgba(0,0,0,0.03) !important;
}
.custom-wb-select:hover {
  background-color: rgba(245, 235, 215, 0.8) !important;
}
.custom-wb-select:focus {
  border-color: #8c7356 !important;
  background-color: #f8f1e3 !important;
  outline: none !important;
}

.worldbook-extract-preview-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  border-bottom: 1px solid rgba(140, 115, 86, 0.2);
  padding-bottom: 8px;
  margin-bottom: 4px;
}

.worldbook-extract-result-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 4px 10px;
  border-radius: 999px;
  border: 1px solid rgba(166, 138, 100, 0.45);
  background: rgba(240, 230, 210, 0.72);
  color: #6d4c41;
  font-size: 12px;
  font-weight: bold;
  letter-spacing: 0.4px;
  white-space: nowrap;
}

.worldbook-extract-generate-btn {
  padding: 6px 14px;
  background-color: transparent;
  border: 1px solid #a68a64;
  color: #5d4037;
  font-weight: bold;
  border-radius: 2px;
  cursor: pointer;
  transition: all 0.2s ease;
  font-family: 'Noto Serif SC', serif;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
}
.worldbook-extract-generate-btn:hover:not(:disabled) {
  background-color: rgba(166, 138, 100, 0.15);
  color: #3e2723;
}
.worldbook-extract-generate-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.worldbook-extract-hint {
  font-size: 13px;
  color: #8c7356;
  line-height: 1.6;
  margin-top: 2px;
  display: flex;
  align-items: center;
  gap: 6px;
  opacity: 0.9;
}

.worldbook-extract-checkbox {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  border-radius: 2px;
  border: 1px solid #a68a64;
  background: rgba(240, 230, 210, 0.3);
  color: #4e342e;
  font-size: 15px;
  font-weight: bold;
  cursor: pointer;
  transition: all 0.2s ease;
}
.worldbook-extract-checkbox:hover {
  background: rgba(240, 230, 210, 0.6);
}

.worldbook-extract-checkbox input {
  width: 18px;
  height: 18px;
  accent-color: #8c7356;
  cursor: pointer;
}

.worldbook-extract-textarea {
  width: 100%;
  border-radius: 2px;
  border: 1px solid #a68a64;
  background: rgba(240, 230, 210, 0.4);
  color: #4e342e;
  padding: 12px;
  font-size: 15px;
  line-height: 1.8;
  resize: vertical;
  outline: none;
  font-family: 'Noto Serif SC', serif;
  box-sizing: border-box;
  transition: all 0.2s ease;
  box-shadow: inset 2px 2px 6px rgba(0,0,0,0.04);
}

.worldbook-extract-textarea:focus {
  border-color: #8c7356;
  background: #f8f1e3;
}

.worldbook-extract-content,
.worldbook-extract-toon {
  min-height: 220px;
}

.worldbook-extract-empty {
  border-radius: 2px;
  border: 1px dashed #a68a64;
  background: rgba(240, 230, 210, 0.5);
  color: #8c7356;
  padding: 16px 18px;
  line-height: 1.7;
  font-size: 14px;
}

.worldbook-extract-actions {
  display: flex;
  justify-content: flex-end;
  gap: 16px;
  margin-top: 24px;
  padding-top: 16px;
  border-top: 1px dashed rgba(166, 138, 100, 0.4);
}

.worldbook-extract-action-btn {
  min-width: 100px;
  min-height: 42px;
  border-radius: 2px;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  font-size: 15px;
  font-weight: bold;
  font-family: 'Noto Serif SC', serif;
  transition: all 0.2s ease;
}

.worldbook-extract-action-btn.cancel {
  background: transparent;
  color: #8c7356;
  border: 1px solid #cbb38d;
}

.worldbook-extract-action-btn.cancel:hover {
  background: rgba(140, 115, 86, 0.1);
  color: #5d4037;
}

.worldbook-extract-action-btn.confirm {
  background-color: #a68a64;
  color: #fffaf0;
  border: 1px solid #8c7356;
  box-shadow: 2px 2px 0 rgba(0, 0, 0, 0.15);
}

.worldbook-extract-action-btn.confirm:hover:not(:disabled) {
  background-color: #8c7356;
  transform: translate(1px, 1px);
  box-shadow: 1px 1px 0 rgba(0, 0, 0, 0.15);
}

.worldbook-extract-action-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
  filter: grayscale(0.8);
}

@media (max-width: 768px) {
  .worldbook-extract-preview-header {
    flex-direction: column;
    align-items: stretch;
  }

  .worldbook-extract-launch {
    align-items: flex-start;
  }

  .worldbook-extract-launch .option-info {
    min-width: 0;
  }

  .worldbook-extract-open-btn,
  .worldbook-extract-generate-btn {
    width: 100%;
    justify-content: center;
  }
}

.chronicle-toolbar {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  margin-bottom: 8px;
}

.chronicle-merge-btn {
  border: 1px solid rgba(140, 115, 86, 0.25);
  background: linear-gradient(180deg, rgba(255, 248, 235, 0.88) 0%, rgba(240, 226, 203, 0.92) 100%);
  color: #6d4c41;
  border-radius: 999px;
  padding: 8px 14px;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  font-size: 12px;
  font-weight: 700;
  box-shadow: 0 4px 10px rgba(80, 55, 35, 0.08);
  transition: all 0.2s ease;
  white-space: nowrap;
}

.chronicle-merge-btn:hover:not(:disabled) {
  transform: translateY(-1px);
  box-shadow: 0 6px 12px rgba(80, 55, 35, 0.12);
}

.chronicle-merge-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.merge-deeds-modal {
  width: min(560px, 92vw);
  background: linear-gradient(180deg, rgba(255, 250, 240, 0.98) 0%, rgba(243, 232, 214, 0.98) 100%);
  border: 2px solid #b89a6a;
  border-radius: 18px;
  box-shadow: 0 18px 36px rgba(0, 0, 0, 0.3);
  padding: 22px 22px 18px;
  position: relative;
}

.merge-deeds-modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 10px;
}

.merge-deeds-modal-header h3 {
  margin: 0;
  color: #6d4c41;
  font-size: 22px;
  font-family: 'Noto Serif SC', serif;
  display: flex;
  align-items: center;
  gap: 10px;
}

.merge-deeds-close-btn {
  position: static !important;
  font-size: 18px !important;
  color: #8c7356;
}

.merge-deeds-modal-desc {
  margin: 0 0 16px;
  color: #8c7356;
  font-size: 13px;
  line-height: 1.7;
}

.merge-deeds-range-row {
  display: flex;
  align-items: flex-end;
  gap: 14px;
  margin-bottom: 16px;
}

.merge-deeds-selector {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.merge-deeds-selector label {
  font-size: 12px;
  color: #7a5c43;
  font-weight: 700;
}

.merge-deeds-select {
  width: 100%;
  min-height: 40px;
  border-radius: 10px;
  border: 1px solid rgba(140, 115, 86, 0.22);
  background: rgba(255, 255, 255, 0.76);
  color: #5d4037;
  padding: 0 12px;
  font-size: 14px;
  outline: none;
}

.merge-deeds-range-arrow {
  color: #b89a6a;
  font-size: 18px;
  padding-bottom: 10px;
}

.merge-deeds-error {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin-bottom: 14px;
  color: #b45309;
  background: rgba(234, 179, 8, 0.12);
  border: 1px solid rgba(234, 179, 8, 0.2);
  border-radius: 10px;
  padding: 10px 12px;
  font-size: 13px;
  line-height: 1.6;
}

.merge-deeds-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}

.merge-deeds-btn {
  min-width: 92px;
  min-height: 40px;
  border-radius: 12px;
  border: none;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  font-size: 13px;
  font-weight: 700;
  transition: all 0.2s ease;
}

.merge-deeds-btn.cancel {
  background: rgba(140, 115, 86, 0.08);
  color: #7a5c43;
}

.merge-deeds-btn.confirm {
  background: linear-gradient(135deg, #d8b67a 0%, #c08a4d 100%);
  color: #fffaf0;
  box-shadow: 0 8px 18px rgba(176, 117, 61, 0.22);
}

.merge-deeds-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

/* 动机与目标软木板风格 */
.lore-objective-board {
  background: #cbb38d;
  border: 4px solid #8c7356;
  border-radius: 4px;
  padding: 15px;
  position: relative;
  box-shadow: inset 0 0 20px rgba(0,0,0,0.2), 2px 4px 8px rgba(0,0,0,0.15);
  background-image:
    radial-gradient(rgba(140, 115, 86, 0.4) 1px, transparent 1px),
    radial-gradient(rgba(140, 115, 86, 0.3) 1px, transparent 1px);
  background-size: 10px 10px;
  background-position: 0 0, 5px 5px;
}

.board-title {
  font-size: 16px;
  font-weight: bold;
  color: #3e2723;
  text-align: center;
  margin-bottom: 12px;
  background: rgba(253, 246, 227, 0.8);
  padding: 4px 10px;
  border-radius: 2px;
  border: 1px dashed #8c7356;
  display: inline-block;
  position: relative;
  left: 50%;
  transform: translateX(-50%);
  box-shadow: 1px 1px 3px rgba(0,0,0,0.1);
}

.objective-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.objective-item {
  background: #fdf6e3;
  padding: 8px 12px;
  border-radius: 2px;
  box-shadow: 1px 2px 4px rgba(0,0,0,0.15);
  position: relative;
  transform: rotate(-0.5deg);
  transition: transform 0.2s;
}
.objective-item:nth-child(even) {
  transform: rotate(0.5deg);
}
.objective-item:hover {
  transform: scale(1.02) rotate(0deg);
  z-index: 2;
}

.objective-item::before {
  content: '';
  position: absolute;
  top: 4px;
  left: 50%;
  transform: translateX(-50%);
  width: 20px;
  height: 6px;
  background: rgba(255,255,255,0.5);
  border: 1px solid rgba(0,0,0,0.1);
  box-shadow: 0 1px 1px rgba(0,0,0,0.05);
}

.obj-label {
  font-size: 12px;
  color: #8c7356;
  font-weight: bold;
  margin-bottom: 4px;
  display: flex;
  align-items: center;
  gap: 6px;
}

.obj-value {
  font-family: 'Noto Serif SC', serif;
  font-size: 14px;
  color: #3e2723;
  line-height: 1.5;
}

.lore-chronicle-card {
  position: relative;
  background:
    linear-gradient(180deg, rgba(253, 246, 227, 0.96) 0%, rgba(244, 233, 216, 0.96) 100%);
  border: 2px solid #b89a6a;
  border-radius: 10px;
  padding: 18px 18px 16px;
  box-shadow:
    inset 0 0 0 1px rgba(255,255,255,0.45),
    0 5px 14px rgba(80, 55, 35, 0.12);
  overflow: hidden;
}

.lore-chronicle-card::before {
  content: '';
  position: absolute;
  inset: 10px;
  border: 1px dashed rgba(140, 115, 86, 0.28);
  border-radius: 8px;
  pointer-events: none;
}

.chronicle-header {
  position: relative;
  z-index: 1;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 18px;
  font-weight: bold;
  color: #5d4037;
  font-family: 'Noto Serif SC', serif;
  margin-bottom: 6px;
}

.chronicle-subtitle {
  position: relative;
  z-index: 1;
  font-size: 12px;
  color: #8c7356;
  margin-bottom: 14px;
  letter-spacing: 0.5px;
}

.chronicle-timeline {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.chronicle-timeline::before {
  content: '';
  position: absolute;
  left: 18px;
  top: 10px;
  bottom: 10px;
  width: 2px;
  background: linear-gradient(180deg, rgba(184, 154, 106, 0) 0%, rgba(184, 154, 106, 0.9) 12%, rgba(184, 154, 106, 0.9) 88%, rgba(184, 154, 106, 0) 100%);
}

.chronicle-event {
  position: relative;
  display: grid;
  grid-template-columns: 38px minmax(0, 1fr);
  gap: 14px;
  align-items: flex-start;
}

.chronicle-node {
  position: relative;
  z-index: 2;
  width: 38px;
  height: 38px;
  border-radius: 50%;
  background: radial-gradient(circle at 30% 30%, #fff7df 0%, #d8b67a 58%, #a97845 100%);
  border: 2px solid #8c7356;
  color: #5d4037;
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: var(--detail-display-font);
  font-size: 22px;
  box-shadow: 0 2px 6px rgba(0,0,0,0.16);
}

.chronicle-paper {
  position: relative;
  min-width: 0;
  background: rgba(255, 251, 240, 0.92);
  border: 1px solid rgba(184, 154, 106, 0.7);
  border-radius: 8px;
  padding: 12px 12px 10px;
  box-shadow:
    2px 3px 0 rgba(184, 154, 106, 0.18),
    inset 0 0 0 1px rgba(255,255,255,0.35);
}

.chronicle-item-actions {
  position: absolute;
  top: 10px;
  right: 10px;
  z-index: 3;
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.chronicle-icon-btn {
  width: 28px;
  height: 28px;
  border-radius: 999px;
  border: 1px solid rgba(184, 154, 106, 0.45);
  background: linear-gradient(180deg, rgba(255, 250, 240, 0.96) 0%, rgba(241, 226, 202, 0.98) 100%);
  color: #8c7356;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  box-shadow: 0 2px 6px rgba(80, 55, 35, 0.12);
  transition: all 0.18s ease;
}

.chronicle-icon-btn i {
  font-size: 12px;
}

.chronicle-icon-btn:hover {
  transform: translateY(-1px);
  box-shadow: 0 4px 10px rgba(80, 55, 35, 0.16);
}

.chronicle-icon-btn.edit:hover {
  color: #2563eb;
  border-color: rgba(37, 99, 235, 0.28);
  background: #eff6ff;
}

.chronicle-icon-btn.delete:hover {
  color: #dc2626;
  border-color: rgba(220, 38, 38, 0.24);
  background: #fef2f2;
}

.chronicle-event-title {
  font-size: 12px;
  font-weight: bold;
  letter-spacing: 1px;
  text-transform: uppercase;
  color: #8c7356;
  margin-bottom: 5px;
  margin-right: 74px;
}

.chronicle-event-text {
  font-family: 'Noto Serif SC', serif;
  font-size: 14px;
  line-height: 1.7;
  color: #4e342e;
  word-break: break-word;
}

.chronicle-empty {
  position: relative;
  z-index: 1;
  margin-left: 52px;
  padding: 12px 14px;
  border-radius: 8px;
  background: rgba(255, 251, 240, 0.82);
  border: 1px dashed rgba(184, 154, 106, 0.6);
  color: #8c7356;
  font-size: 13px;
  font-family: 'Noto Serif SC', serif;
}

/* ═══════════════════════════════════════════════════════════════════
   人物事迹弹窗 · Persona 5 风格（红黑撞色 + 圆润 + 之字形布局）
   ═══════════════════════════════════════════════════════════════════ */

/* 与 CharacterDetailModal 主体色一致：羊皮纸 + 深棕 + 暖金，
   保留 P5 的几何/形状/动画语言，仅将主红黑替换为深酒红 + 深棕。 */
.deeds-card {
  --p5-red: #8b2e2e;          /* 深酒红：呼应秘密记录 #991b1b 但更温暖 */
  --p5-red-deep: #6d2222;
  --p5-red-soft: #a83a3a;
  --p5-black: #3e2723;        /* 详情页主深棕，全局基色 */
  --p5-black-soft: #5d4037;
  --p5-cream: #f1e4c3;        /* 详情页 .tab-pane 主米色 */
  --p5-cream-warm: #e6d5b8;
  --p5-paper: #fdf6e3;        /* 详情页 .scroll-body / .objective-item 纸面 */
  --p5-paper-soft: #f4ecd8;
  --p5-gold: #c6a664;         /* 详情页金色锚点 */
  --p5-gold-deep: #a68a64;
  --p5-ink: #4e342e;          /* 详情页正文棕墨 */
  --p5-frame: #8c7356;        /* 详情页框线棕 */
}

.deeds-overlay {
  background: radial-gradient(circle at 30% 20%, rgba(62, 39, 35, 0.78) 0%, rgba(20, 12, 8, 0.92) 70%);
  backdrop-filter: blur(8px) saturate(110%);
  -webkit-backdrop-filter: blur(8px) saturate(110%);
}

.deeds-card {
  position: relative;
  width: 720px;
  max-width: 92vw;
  max-height: 88vh;
  background:
    /* 与详情页 tab-pane 一致的纸面纹理：暖米 + 极淡棕色斜纹 */
    linear-gradient(180deg, rgba(253, 246, 227, 0.55) 0%, rgba(241, 228, 195, 0) 100%),
    var(--p5-cream);
  border-radius: 32px;
  border: 4px solid var(--p5-black);
  box-shadow:
    14px 14px 0 0 var(--p5-red),
    16px 16px 0 4px var(--p5-black),
    0 24px 60px rgba(62, 39, 35, 0.45),
    inset 0 0 0 1px rgba(253, 246, 227, 0.35);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  font-family: 'Noto Sans SC', 'Noto Serif SC', sans-serif;
  isolation: isolate;
  animation: deedsCardEnter 0.45s cubic-bezier(0.34, 1.56, 0.64, 1) both;
}

@keyframes deedsCardEnter {
  0%   { transform: scale(0.6) rotate(-4deg); opacity: 0; }
  60%  { transform: scale(1.04) rotate(1deg); opacity: 1; }
  100% { transform: scale(1) rotate(0); opacity: 1; }
}

.deeds-bg-streak {
  position: absolute;
  z-index: 0;
  pointer-events: none;
}
.deeds-bg-streak.streak-a {
  top: -40px; right: -80px;
  width: 360px; height: 200px;
  background: linear-gradient(135deg, var(--p5-red) 0%, var(--p5-red-deep) 100%);
  transform: rotate(-22deg);
  border-radius: 60px;
  opacity: 0.88;
  box-shadow: -10px 10px 0 var(--p5-black);
}
.deeds-bg-streak.streak-b {
  bottom: -60px; left: -90px;
  width: 320px; height: 180px;
  background: linear-gradient(135deg, var(--p5-black) 0%, var(--p5-black-soft) 100%);
  transform: rotate(-18deg);
  border-radius: 60px;
  opacity: 0.94;
}

.deeds-bg-dots {
  position: absolute;
  inset: 0;
  z-index: 0;
  pointer-events: none;
  background-image:
    radial-gradient(circle at 1px 1px, rgba(62, 39, 35, 0.10) 1px, transparent 1.5px);
  background-size: 14px 14px;
  mask-image: linear-gradient(180deg, transparent 0%, black 30%, black 100%);
}

.deeds-bg-corner-tl,
.deeds-bg-corner-br {
  position: absolute;
  z-index: 0;
  width: 40px; height: 40px;
  border: 4px solid var(--p5-black);
  pointer-events: none;
}
.deeds-bg-corner-tl {
  top: 14px; left: 14px;
  border-right: none; border-bottom: none;
  border-radius: 16px 0 0 0;
}
.deeds-bg-corner-br {
  bottom: 14px; right: 14px;
  border-left: none; border-top: none;
  border-radius: 0 0 16px 0;
}

.deeds-header {
  position: relative;
  z-index: 2;
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: center;
  gap: 16px;
  padding: 22px 26px 16px;
}

.deeds-header-left {
  display: flex;
  align-items: center;
  gap: 12px;
  z-index: 2;
}

.deeds-mark-circle {
  width: 56px; height: 56px;
  border-radius: 50%;
  background: radial-gradient(circle at 30% 30%, var(--p5-black-soft) 0%, var(--p5-black) 100%);
  border: 3px solid var(--p5-cream);
  outline: 3px solid var(--p5-black);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--p5-gold);
  font-size: 22px;
  transform: rotate(-8deg);
  box-shadow: 4px 4px 0 var(--p5-red), inset 0 0 8px rgba(198, 166, 100, 0.25);
}

.deeds-mark-meta {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.deeds-mark-tag {
  font-size: 11px;
  font-weight: 900;
  letter-spacing: 2px;
  color: var(--p5-cream);
  background: var(--p5-black);
  padding: 4px 10px;
  border-radius: 12px;
  display: inline-block;
  width: fit-content;
  transform: skewX(-8deg);
}

.deeds-mark-sub {
  font-size: 11px;
  color: var(--p5-black);
  letter-spacing: 1.5px;
  font-weight: 700;
  font-family: 'Bebas Neue', 'Noto Sans SC', sans-serif;
  opacity: 0.7;
}

.deeds-header-titles {
  text-align: center;
  z-index: 2;
  transform: rotate(-2deg);
}
.deeds-title-en {
  font-family: 'Cormorant Garamond', 'Cinzel', 'Bebas Neue', 'Noto Serif SC', serif;
  font-size: 32px;
  font-weight: 700;
  line-height: 0.92;
  color: var(--p5-black);
  letter-spacing: 3px;
  -webkit-text-stroke: 0.5px var(--p5-black);
  text-shadow:
    3px 3px 0 var(--p5-red),
    4px 4px 0 var(--p5-black);
}
.deeds-title-cn {
  display: inline-block;
  margin-top: 6px;
  padding: 3px 14px;
  font-size: 13px;
  font-weight: 800;
  letter-spacing: 6px;
  color: var(--p5-cream);
  background: var(--p5-red);
  border-radius: 999px;
  border: 2px solid var(--p5-black);
  transform: rotate(2deg);
  box-shadow: 2px 2px 0 var(--p5-black);
}

.deeds-header-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  z-index: 2;
}

.deeds-merge-btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 10px 16px;
  border-radius: 999px;
  background: linear-gradient(180deg, var(--p5-black-soft) 0%, var(--p5-black) 100%);
  color: var(--p5-gold);
  border: 3px solid var(--p5-black);
  font-family: 'Cormorant Garamond', 'Cinzel', 'Bebas Neue', sans-serif;
  font-size: 14px;
  font-weight: 700;
  letter-spacing: 3px;
  cursor: pointer;
  box-shadow: 4px 4px 0 var(--p5-red);
  transition: transform 0.15s ease, box-shadow 0.15s ease, background 0.15s ease, color 0.15s ease;
  white-space: nowrap;
}
.deeds-merge-btn:hover:not(:disabled) {
  background: linear-gradient(180deg, var(--p5-red) 0%, var(--p5-red-deep) 100%);
  color: var(--p5-cream);
  transform: translate(-2px, -2px);
  box-shadow: 6px 6px 0 var(--p5-black);
}
.deeds-merge-btn:active:not(:disabled) {
  transform: translate(2px, 2px);
  box-shadow: 0 0 0 var(--p5-red);
}
.deeds-merge-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
  box-shadow: 4px 4px 0 rgba(140, 115, 86, 0.4);
}

.deeds-close-btn {
  width: 42px; height: 42px;
  border-radius: 50%;
  background: var(--p5-paper);
  border: 3px solid var(--p5-black);
  color: var(--p5-black);
  font-size: 16px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.18s ease;
  box-shadow: 3px 3px 0 var(--p5-black);
}
.deeds-close-btn:hover {
  background: linear-gradient(135deg, var(--p5-red) 0%, var(--p5-red-deep) 100%);
  color: var(--p5-gold);
  transform: rotate(90deg) translate(0, 2px);
}

.deeds-divider {
  position: relative;
  z-index: 2;
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  gap: 12px;
  padding: 0 26px 14px;
}
.deeds-divider-bar {
  height: 4px;
  background: var(--p5-black);
  border-radius: 4px;
  position: relative;
}
.deeds-divider-bar::before {
  content: '';
  position: absolute;
  inset: 1px 4px;
  background: repeating-linear-gradient(
    90deg,
    var(--p5-red) 0 8px,
    transparent 8px 16px
  );
}
.deeds-divider-stamp {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 6px 14px;
  background: var(--p5-paper);
  border: 3px solid var(--p5-black);
  border-radius: 999px;
  font-family: 'Cormorant Garamond', 'Cinzel', 'Bebas Neue', sans-serif;
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 3.5px;
  color: var(--p5-black);
  transform: rotate(-1.5deg);
  box-shadow: 3px 3px 0 var(--p5-red);
}
.deeds-divider-stamp .dot {
  color: var(--p5-gold);
  font-size: 11px;
}

.deeds-body {
  position: relative;
  z-index: 2;
  flex: 1;
  min-height: 200px;
  overflow-y: auto;
  padding: 8px 26px 28px;
}
.deeds-body::-webkit-scrollbar { width: 8px; }
.deeds-body::-webkit-scrollbar-track {
  background: rgba(140, 115, 86, 0.08);
  border-radius: 4px;
}
.deeds-body::-webkit-scrollbar-thumb {
  background: var(--p5-frame);
  border-radius: 4px;
}
.deeds-body::-webkit-scrollbar-thumb:hover { background: var(--p5-red); }

.deeds-zigzag {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 20px;
  padding: 6px 0;
}

.deeds-event {
  position: relative;
  display: grid;
  grid-template-columns: 76px minmax(0, 1fr);
  gap: 16px;
  align-items: center;
  animation: deedSlideIn 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) both;
}
.deeds-event.alt {
  grid-template-columns: minmax(0, 1fr) 76px;
}
.deeds-event.alt .deeds-stamp { order: 2; }
.deeds-event.alt .deeds-paper-wrap { order: 1; }

@keyframes deedSlideIn {
  0%   { opacity: 0; transform: translateY(20px); }
  100% { opacity: 1; transform: translateY(0); }
}
.deeds-event:nth-child(2) { animation-delay: 0.05s; }
.deeds-event:nth-child(3) { animation-delay: 0.1s; }
.deeds-event:nth-child(4) { animation-delay: 0.15s; }
.deeds-event:nth-child(5) { animation-delay: 0.2s; }

.deeds-stamp {
  position: relative;
  width: 76px; height: 76px;
}
.deeds-stamp-shadow {
  position: absolute;
  inset: 6px -4px -4px 6px;
  background: var(--p5-black);
  clip-path: polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%);
}
.deeds-stamp-body {
  position: absolute;
  inset: 0;
  background:
    radial-gradient(circle at 30% 30%, var(--p5-red-soft) 0%, var(--p5-red) 60%, var(--p5-red-deep) 100%);
  border: 3px solid var(--p5-black);
  clip-path: polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: var(--p5-gold);
  transform: rotate(-6deg);
  transition: transform 0.25s cubic-bezier(0.34, 1.56, 0.64, 1);
}
.deeds-event.alt .deeds-stamp-body { transform: rotate(6deg); }
.deeds-event:hover .deeds-stamp-body {
  transform: rotate(-3deg) scale(1.06);
}
.deeds-event.alt:hover .deeds-stamp-body {
  transform: rotate(3deg) scale(1.06);
}

.deeds-stamp-num {
  font-family: 'Cormorant Garamond', 'Cinzel', 'Bebas Neue', serif;
  font-size: 28px;
  font-weight: 700;
  line-height: 1;
  letter-spacing: 1px;
  text-shadow:
    1px 1px 0 var(--p5-black),
    2px 2px 0 rgba(0, 0, 0, 0.4);
}
.deeds-stamp-label {
  font-family: 'Cinzel', 'Cormorant Garamond', sans-serif;
  font-size: 9px;
  letter-spacing: 2.5px;
  margin-top: 2px;
  opacity: 0.92;
  color: var(--p5-cream);
}

.deeds-stamp-spark {
  position: absolute;
  top: -6px; right: -6px;
  width: 18px; height: 18px;
  background: radial-gradient(circle at 30% 30%, #f8e0a0 0%, var(--p5-gold) 60%, var(--p5-gold-deep) 100%);
  border: 2px solid var(--p5-black);
  border-radius: 50%;
  box-shadow: 0 0 10px rgba(198, 166, 100, 0.7);
  animation: stampSpark 1.8s ease-in-out infinite;
}
@keyframes stampSpark {
  0%, 100% { transform: scale(1); opacity: 1; }
  50%      { transform: scale(1.25); opacity: 0.7; }
}

.deeds-paper-wrap {
  position: relative;
  min-width: 0;
}
.deeds-paper-shadow {
  position: absolute;
  inset: 6px -6px -6px 6px;
  background: var(--p5-black);
  border-radius: 18px;
  z-index: 0;
}
.deeds-paper {
  position: relative;
  background:
    /* 与详情页 .objective-item / .scroll-body 一致的暖纸 */
    linear-gradient(180deg, var(--p5-paper) 0%, var(--p5-paper-soft) 100%);
  border: 3px solid var(--p5-black);
  border-radius: 18px;
  padding: 26px 18px 16px 22px;
  z-index: 1;
  transition: transform 0.25s cubic-bezier(0.34, 1.56, 0.64, 1);
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.4);
}
.deeds-event:hover .deeds-paper {
  transform: translate(-3px, -3px);
}
.deeds-event:hover .deeds-paper-shadow {
  transform: translate(3px, 3px);
}

.deeds-paper-ribbon {
  position: absolute;
  top: -12px;
  left: 18px;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 12px;
  background: linear-gradient(180deg, var(--p5-red) 0%, var(--p5-red-deep) 100%);
  color: var(--p5-gold);
  font-family: 'Cormorant Garamond', 'Cinzel', 'Bebas Neue', serif;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 3px;
  border: 2px solid var(--p5-black);
  border-radius: 999px;
  box-shadow: 2px 2px 0 var(--p5-black);
  transform: rotate(-3deg);
}
.deeds-paper-ribbon .num {
  font-size: 11px;
  background: var(--p5-paper);
  color: var(--p5-red-deep);
  padding: 1px 7px;
  border-radius: 999px;
  letter-spacing: 0.5px;
  font-weight: 700;
}

.deeds-paper-actions {
  position: absolute;
  top: -10px;
  right: 14px;
  display: inline-flex;
  gap: 6px;
  z-index: 2;
}
.deeds-icon-btn {
  width: 30px; height: 30px;
  border-radius: 50%;
  background: var(--p5-paper);
  border: 2.5px solid var(--p5-black);
  color: var(--p5-black);
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  box-shadow: 2px 2px 0 var(--p5-black);
  transition: all 0.15s ease;
}
.deeds-icon-btn:hover {
  transform: translate(-1px, -1px);
  box-shadow: 3px 3px 0 var(--p5-black);
}
.deeds-icon-btn.edit:hover {
  background: linear-gradient(135deg, #f8e0a0 0%, var(--p5-gold) 100%);
  color: var(--p5-black);
}
.deeds-icon-btn.delete:hover {
  background: linear-gradient(135deg, var(--p5-red) 0%, var(--p5-red-deep) 100%);
  color: var(--p5-gold);
}

.deeds-paper-text {
  font-family: 'Noto Serif SC', 'Noto Sans SC', serif;
  font-size: 14.5px;
  line-height: 1.75;
  color: var(--p5-ink);
  word-break: break-word;
  position: relative;
  z-index: 1;
  padding-right: 32px;
}

.deeds-paper-corner-stamp {
  position: absolute;
  bottom: -10px;
  right: 14px;
  font-family: 'Cormorant Garamond', 'Cinzel', 'Bebas Neue', serif;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 3px;
  color: var(--p5-red-deep);
  background: var(--p5-paper);
  padding: 3px 9px;
  border: 2px solid var(--p5-red);
  border-radius: 999px;
  transform: rotate(4deg);
  box-shadow: 1.5px 1.5px 0 var(--p5-red-deep);
}

.deeds-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 18px;
  padding: 50px 20px 30px;
}
.deeds-empty-stamp {
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 160px; height: 160px;
  border: 6px double var(--p5-red-deep);
  border-radius: 50%;
  justify-content: center;
  color: var(--p5-red-deep);
  font-family: 'Cormorant Garamond', 'Cinzel', 'Bebas Neue', serif;
  font-weight: 700;
  letter-spacing: 5px;
  transform: rotate(-12deg);
  background: var(--p5-paper);
  box-shadow: 6px 6px 0 var(--p5-black);
}
.deeds-empty-stamp .big {
  font-size: 56px;
  font-weight: 900;
  line-height: 0.9;
}
.deeds-empty-stamp .small {
  font-size: 22px;
  margin-top: 4px;
}
.deeds-empty-text {
  font-family: 'Noto Serif SC', sans-serif;
  font-size: 13px;
  color: var(--p5-black);
  text-align: center;
  line-height: 1.8;
  letter-spacing: 1px;
  opacity: 0.75;
}

@media (max-width: 720px) {
  .deeds-card {
    border-radius: 24px;
    border-width: 3px;
    box-shadow:
      9px 9px 0 0 var(--p5-red),
      11px 11px 0 3px var(--p5-black),
      0 16px 40px rgba(62, 39, 35, 0.45);
  }
  .deeds-header {
    grid-template-columns: 1fr auto;
    grid-template-rows: auto auto;
    gap: 10px;
    padding: 16px 16px 12px;
  }
  .deeds-header-left { grid-row: 1; grid-column: 1; }
  .deeds-header-actions { grid-row: 1; grid-column: 2; }
  .deeds-header-titles {
    grid-row: 2;
    grid-column: 1 / -1;
    margin-top: 4px;
  }
  .deeds-title-en { font-size: 24px; }
  .deeds-title-cn { font-size: 11px; letter-spacing: 4px; }
  .deeds-mark-circle { width: 44px; height: 44px; font-size: 18px; }
  .deeds-mark-tag { font-size: 9px; padding: 3px 8px; }
  .deeds-mark-sub { font-size: 10px; }
  .deeds-merge-btn { padding: 8px 12px; font-size: 11px; letter-spacing: 1.5px; }
  .deeds-merge-btn span { display: none; }
  .deeds-close-btn { width: 36px; height: 36px; font-size: 14px; }
  .deeds-divider { padding: 0 16px 10px; }
  .deeds-divider-stamp { font-size: 10px; padding: 5px 10px; letter-spacing: 2px; }
  .deeds-body { padding: 6px 16px 22px; }
  .deeds-event {
    grid-template-columns: 60px minmax(0, 1fr);
    gap: 12px;
  }
  .deeds-event.alt {
    grid-template-columns: 60px minmax(0, 1fr);
  }
  .deeds-event.alt .deeds-stamp { order: 1; }
  .deeds-event.alt .deeds-paper-wrap { order: 2; }
  .deeds-stamp { width: 60px; height: 60px; }
  .deeds-stamp-num { font-size: 20px; }
  .deeds-stamp-label { font-size: 8px; }
  .deeds-stamp-spark { width: 14px; height: 14px; }
  .deeds-paper {
    padding: 22px 14px 14px 16px;
    border-radius: 14px;
  }
  .deeds-paper-shadow { border-radius: 14px; inset: 5px -5px -5px 5px; }
  .deeds-paper-ribbon { left: 12px; font-size: 10px; padding: 3px 9px; }
  .deeds-paper-text { font-size: 13.5px; line-height: 1.7; padding-right: 8px; }
  .deeds-paper-corner-stamp { font-size: 9px; padding: 2px 7px; }
  .deeds-icon-btn { width: 26px; height: 26px; font-size: 10px; }
  .deeds-empty-stamp { width: 130px; height: 130px; }
  .deeds-empty-stamp .big { font-size: 44px; }
  .deeds-empty-stamp .small { font-size: 17px; }
  .deeds-bg-streak.streak-a {
    width: 240px; height: 140px;
    top: -20px; right: -60px;
  }
  .deeds-bg-streak.streak-b {
    width: 220px; height: 130px;
    bottom: -40px; left: -60px;
  }
}

@media (max-width: 420px) {
  .deeds-title-en { font-size: 20px; }
  .deeds-merge-btn { padding: 7px 10px; }
  .deeds-merge-btn i { font-size: 11px; }
  .deeds-event { grid-template-columns: 52px minmax(0, 1fr); gap: 10px; }
  .deeds-event.alt { grid-template-columns: 52px minmax(0, 1fr); }
  .deeds-stamp { width: 52px; height: 52px; }
  .deeds-stamp-num { font-size: 17px; }
  .deeds-stamp-label { font-size: 7px; }
  .deeds-paper-text { font-size: 13px; }
}

@media (max-width: 480px) {
  .deeds-bg-corner-tl, .deeds-bg-corner-br { display: none; }
}

.scroll-divider {
  text-align: center;
  margin: 15px 0;
  color: #a88f6a;
  position: relative;
}
.scroll-divider::before, .scroll-divider::after {
  content: '';
  position: absolute;
  top: 50%;
  width: 40%;
  height: 1px;
  background: #cbb38d;
}
.scroll-divider::before { left: 0; }
.scroll-divider::after { right: 0; }

/* Closed Scroll Styles */
.closed-scroll-wrapper {
  position: relative;
  width: 80%;
  margin: 30px auto 10px;
  height: 50px;
  display: flex;
  align-items: center;
  cursor: pointer;
  transition: transform 0.2s, filter 0.2s;
  filter: drop-shadow(0 4px 6px rgba(0,0,0,0.2));
}

.closed-scroll-wrapper:hover {
  transform: translateY(-2px) scale(1.02);
  filter: drop-shadow(0 6px 10px rgba(0,0,0,0.3));
}

.closed-scroll-wrapper:active {
  transform: translateY(1px) scale(0.98);
}

.closed-scroll-knob {
  width: 24px;
  height: 36px;
  background: linear-gradient(to bottom, #b89a6a 0%, #e6d5b8 30%, #a88f6a 70%, #5d4037 100%);
  border: 2px solid #5d4037;
  border-radius: 4px;
  z-index: 2;
  box-shadow: inset 0 0 4px rgba(0,0,0,0.3);
}

.closed-scroll-knob.left {
  border-right: none;
  border-radius: 8px 0 0 8px;
}

.closed-scroll-knob.right {
  border-left: none;
  border-radius: 0 8px 8px 0;
}

.closed-scroll-body {
  flex: 1;
  height: 44px;
  background: linear-gradient(to bottom, #d8c29d 0%, #fdf6e3 40%, #e6d5b8 60%, #a88f6a 100%);
  border-top: 2px solid #5d4037;
  border-bottom: 2px solid #5d4037;
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 10px;
  color: #5d4037;
  font-weight: bold;
  font-family: 'Noto Serif SC', serif;
  font-size: 16px;
  letter-spacing: 1px;
  text-shadow: 1px 1px 0 rgba(255,255,255,0.6);
  z-index: 1;
  position: relative;
  overflow: hidden;
}

/* 绑在卷轴上的丝带 */
.closed-scroll-ribbon {
  position: absolute;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%);
  width: 16px;
  height: 52px;
  background: #991b1b;
  border-left: 2px solid #7f1d1d;
  border-right: 2px solid #7f1d1d;
  z-index: 3;
  box-shadow: 2px 0 4px rgba(0,0,0,0.2);
}

.closed-scroll-ribbon::after {
  content: '';
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 24px;
  height: 24px;
  background: #dc2626;
  border: 2px solid #7f1d1d;
  border-radius: 50%;
  box-shadow: inset 0 0 4px rgba(0,0,0,0.5), 0 2px 4px rgba(0,0,0,0.3);
}

.closed-scroll-body i {
  position: relative;
  z-index: 4;
  color: #fdf6e3;
  text-shadow: 0 1px 2px rgba(0,0,0,0.8);
  font-size: 18px;
  margin-right: 15px;
}

.closed-scroll-body span {
  position: relative;
  z-index: 4;
}

/* Portrait Action Modal Styles */
.portrait-action-modal {
  position: fixed;
  inset: 0;
  z-index: 3000;
  background: rgba(15, 20, 30, 0.8);
  backdrop-filter: blur(4px);
  display: flex;
  justify-content: center;
  align-items: center;
}

.portrait-action-panel {
  position: relative;
  background: #e6d5b8;
  border: 4px solid #8c7356;
  border-radius: 8px;
  width: 320px;
  padding: 0;
  box-shadow:
    0 10px 25px rgba(0,0,0,0.5),
    inset 0 0 0 2px #fdf6e3,
    inset 0 0 20px rgba(140, 115, 86, 0.2);
  display: flex;
  flex-direction: column;
}

.portrait-panel-deco-top,
.portrait-panel-deco-bottom {
  position: absolute;
  left: 10px;
  right: 10px;
  height: 4px;
  background: #cbb38d;
  border-radius: 2px;
}

.portrait-panel-deco-top { top: 4px; }
.portrait-panel-deco-bottom { bottom: 4px; }

.portrait-panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 15px 20px 10px;
  border-bottom: 2px dashed #cbb38d;
  margin-bottom: 10px;
}

.portrait-panel-title {
  font-size: 20px;
  font-weight: bold;
  color: #3e2723;
  display: flex;
  align-items: center;
  gap: 8px;
}
.portrait-panel-title i {
  color: #8c7356;
}

.portrait-btn-close {
  background: transparent;
  border: none;
  color: #8c7356;
  font-size: 20px;
  cursor: pointer;
  transition: all 0.2s;
  padding: 4px;
}
.portrait-btn-close:hover {
  color: #ef4444;
  transform: scale(1.1) rotate(90deg);
}

.portrait-action-body {
  padding: 10px 20px 20px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.portrait-action-btn {
  display: flex;
  align-items: center;
  gap: 15px;
  padding: 12px 15px;
  background: #fdf6e3;
  border: 2px solid #cbb38d;
  border-radius: 6px;
  cursor: pointer;
  text-align: left;
  transition: all 0.2s cubic-bezier(0.25, 0.46, 0.45, 0.94);
  position: relative;
  overflow: hidden;
}

.portrait-action-btn:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 4px 8px rgba(0,0,0,0.1);
  border-color: #8c7356;
}

.portrait-action-btn:active:not(:disabled) {
  transform: translateY(1px);
  box-shadow: 0 1px 2px rgba(0,0,0,0.1);
}

.portrait-action-btn i {
  font-size: 24px;
  width: 30px;
  text-align: center;
  z-index: 2;
}

.btn-text {
  display: flex;
  flex-direction: column;
  z-index: 2;
}

.btn-main-text {
  font-size: 16px;
  font-weight: bold;
  color: #3e2723;
}

.btn-sub-text {
  font-size: 12px;
  color: #8c7356;
  margin-top: 2px;
}

/* 按钮颜色定制 */
.btn-local i { color: #2563eb; }
.btn-local:hover:not(:disabled) { background: #eff6ff; border-color: #93c5fd; }

.btn-url i { color: #059669; }
.btn-url:hover:not(:disabled) { background: #ecfdf5; border-color: #6ee7b7; }

.btn-danger {
  margin-top: 5px;
  background: #fef2f2;
  border-color: #fca5a5;
}
.btn-danger i { color: #ef4444; }
.btn-danger .btn-main-text { color: #991b1b; }
.btn-danger:hover:not(:disabled) { background: #fee2e2; border-color: #f87171; }

.portrait-divider {
  display: flex;
  align-items: center;
  text-align: center;
  color: #a88f6a;
  font-size: 12px;
  font-weight: bold;
  margin: 5px 0;
}
.portrait-divider::before,
.portrait-divider::after {
  content: '';
  flex: 1;
  border-bottom: 1px dashed #cbb38d;
}
.portrait-divider span {
  padding: 0 10px;
}

/* AI 按钮特效 */
.btn-ai {
  background: #faf5ff;
  border-color: #d8b4fe;
}
.btn-ai i {
  color: #9333ea;
  text-shadow: 0 0 5px rgba(147, 51, 234, 0.4);
}
.btn-ai .btn-main-text { color: #6b21a8; }
.btn-ai .btn-sub-text { color: #9333ea; }

.btn-ai:hover:not(:disabled) {
  border-color: #a855f7;
  box-shadow: 0 4px 12px rgba(147, 51, 234, 0.2);
}

.ai-glow-bg {
  position: absolute;
  top: -50%;
  left: -50%;
  width: 200%;
  height: 200%;
  background: radial-gradient(circle, rgba(168, 85, 247, 0.15) 0%, transparent 70%);
  animation: rotateGlow 6s linear infinite;
  z-index: 1;
  pointer-events: none;
}

.btn-ai.is-generating {
  opacity: 0.8;
  cursor: wait;
}

@keyframes rotateGlow {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

@media (max-width: 850px) {
  .fold-line-1, .fold-line-2 {
    display: none;
  }
  .pixel-modal-overlay {
    align-items: flex-start;
    overflow-y: auto;
    padding: 8px 0 16px;
    overscroll-behavior: contain;
    -webkit-overflow-scrolling: touch;
  }

  .pixel-panel-container {
    width: 95vw;
    height: auto;
    min-height: calc(100vh - 24px);
    min-height: calc(100dvh - 24px);
    flex-direction: column;
  }

  .ambient-glow {
    animation-duration: 8.5s;
  }

  .particle {
    width: 2px;
    height: 2px;
    box-shadow: 0 0 4px 1px rgba(240,216,154,0.45);
    animation-duration: 10s;
  }

  .epic-char-modal-enter-active .pixel-panel-container {
    animation-duration: 0.42s;
  }

  .epic-char-modal-leave-active .pixel-panel-container {
    animation-duration: 0.28s;
  }

  .dark-item-modal,
  .item-artifact-modal {
    backdrop-filter: blur(3px);
    -webkit-backdrop-filter: blur(3px);
  }

  .portrait-generating-overlay {
    backdrop-filter: none;
    -webkit-backdrop-filter: none;
  }
  .pixel-tabs {
    position: relative;
    flex-direction: row;
    width: 100%;
    margin-top: 0;
    margin-bottom: -12px;
    margin-right: 0;
    justify-content: center;
    align-items: flex-end;
    flex-wrap: nowrap;
    z-index: 20;
    gap: 5px;
    padding: 0 8px 14px;
    box-sizing: border-box;
  }
  .pixel-tabs::after {
    content: '';
    position: absolute;
    left: 8px;
    right: 8px;
    bottom: 3px;
    height: 12px;
    background: linear-gradient(180deg, rgba(233, 215, 180, 0.92) 0%, rgba(216, 194, 157, 0.98) 100%);
    border: 2px solid rgba(140, 115, 86, 0.78);
    border-bottom: none;
    border-radius: 12px 12px 0 0;
    box-shadow: 0 2px 6px rgba(0,0,0,0.12);
    pointer-events: none;
    z-index: 0;
  }
  .pixel-tab {
    padding-right: 0;
    padding-bottom: 0;
    margin-left: 0;
    width: 44px;
    height: 40px;
    flex: 1 1 0;
    max-width: 44px;
    min-width: 38px;
    margin: 0;
    z-index: 1;
    filter: drop-shadow(0 4px 6px rgba(0,0,0,0.28));
    transform-origin: center bottom;
  }
  .tab-icon-img {
    width: 19px;
    height: 19px;
  }
  .pixel-tab.active {
    transform: translateY(-2px);
  }
  .pixel-tab.active::after {
    content: '';
    position: absolute;
    left: 50%;
    bottom: -7px;
    transform: translateX(-50%);
    width: 18px;
    height: 8px;
    background: #d8c29d;
    border: 2px solid #8c7356;
    border-top: none;
    border-radius: 0 0 5px 5px;
    box-shadow: 0 2px 0 rgba(0,0,0,0.08);
  }
  .tab-active-indicator {
    display: none;
  }
  .pixel-parchment {
    padding: 15px 10px;
    flex: none;
    min-height: 0;
  }
  
  .pixel-parchment::before,
  .pixel-parchment::after {
    display: none;
  }

  .tab-content {
    display: block;
    flex: none;
    overflow: visible;
  }

  .tab-pane {
    flex: none;
    height: auto;
    overflow: visible;
    overscroll-behavior: auto;
  }

  .attributes-tab-pane,
  .talents-tab-pane {
    overflow: visible;
  }
  .pixel-header {
    gap: 15px;
    flex-direction: column;
    align-items: center;
    margin-bottom: 5px;
    width: 100%;
  }
  .stats-section {
    width: 100%;
    align-items: center;
  }
  .stats-inner {
    align-items: center;
    gap: 6px;
  }
  .char-name {
    font-size: 24px;
    text-align: center;
    margin-bottom: 4px;
  }
  .bar-row {
    justify-content: center;
  }
  .bar-wrapper {
    width: 200px;
    height: 20px;
  }
  .bar-fill-container {
    top: 25%;
    left: 3.125%;
    width: 93.75%;
    height: 50%;
  }
  .bar-text {
    font-size: 13px;
  }
  .wealth-row {
    justify-content: center;
    padding-right: 0;
    font-size: 20px;
    margin-top: 5px;
  }
  .portrait-box {
    width: 64px;
    height: 64px;
  }
  .level-text {
    font-size: 12px;
  }
  .equipment-grid {
    gap: 15px 15px;
  }
  .equip-slot-wrapper .pixel-slot {
    transform: scale(1.2) !important;
  }
  .items-grid {
    grid-template-columns: repeat(4, 1fr);
    padding: 5px 5px 20px 5px;
    gap: 20px 10px;
    overflow: visible;
    flex: none;
  }

  .inventory-layout {
    display: block !important;
    height: auto !important;
    overflow: visible !important;
  }

  .custom-scrollbar {
    display: none;
  }

  .talents-tab-pane {
    overflow: visible;
  }
  .ts-book-container {
    flex-direction: column;
    flex: none;
    height: auto;
    gap: 12px;
  }
  .ts-list-pane {
    flex: none;
    border-right: none;
    border-bottom: 2px dashed #8c7356;
    padding-right: 0;
    padding-bottom: 12px;
    max-height: none;
    min-height: 0;
    overflow: visible;
  }
  .ts-section-header {
    font-size: 16px;
    margin-bottom: 8px;
  }
  .ts-list-item {
    padding: 6px 10px;
  }
  .ts-list-item.active::after {
    display: none;
  }
  .ts-item-name {
    font-size: 14px;
  }
  .ts-detail-pane {
    flex: none;
    min-height: 0;
    overflow: visible;
    padding: 8px 0 12px 0;
  }
  .ts-detail-content {
    height: auto;
    min-height: 0;
  }
  .ts-detail-header {
    gap: 10px;
    margin-bottom: 10px;
    padding-bottom: 8px;
  }
  .ts-detail-header-info {
    gap: 6px;
  }
  .ts-detail-title {
    font-size: 18px;
  }
  .ts-detail-tags {
    gap: 6px;
  }
  .ts-detail-badge,
  .ts-stat {
    font-size: 12px;
  }
  .ts-desc-box {
    flex: none;
    min-height: auto;
    overflow-y: auto;
    padding: 12px 10px;
  }
  .ts-detail-desc {
    flex: 1 0 auto;
    overflow: visible;
    max-height: none;
    margin-bottom: 12px;
    padding-right: 0;
    font-size: 14px;
  }
  .ts-detail-effect {
    padding: 12px 10px 10px;
  }
  .ts-effect-text {
    font-size: 13px;
  }
  .ts-empty-detail {
    min-height: 160px;
    font-size: 16px;
    padding: 16px 10px;
  }
  .dossier-grid {
    grid-template-columns: 1fr;
  }
  .lore-section-flex {
    flex-direction: column;
  }
  .secrets-content-wrapper {
    padding: 0 5px 20px;
  }
  .lore-dossier-card {
    padding: 10px 15px;
  }
  .dossier-header {
    font-size: 16px;
    margin-bottom: 10px;
  }
  .dossier-grid {
    gap: 8px 15px;
  }
  .dossier-value {
    font-size: 14px;
  }
  .lore-ribbon-card {
    padding: 15px 10px 10px;
    margin-top: 5px;
  }
  .ribbon-content {
    max-height: none;
    overflow: visible;
    font-size: 13px;
  }
  .lore-objective-board {
    padding: 10px;
  }
  .obj-label {
    font-size: 11px;
  }
  .obj-value {
    font-size: 13px;
  }
  .lore-chronicle-card {
    padding: 14px 12px 12px;
  }
  .chronicle-subtitle {
    font-size: 11px;
    line-height: 1.4;
  }
  .chronicle-event {
    grid-template-columns: 32px minmax(0, 1fr);
    gap: 10px;
  }
  .chronicle-node {
    width: 32px;
    height: 32px;
    font-size: 18px;
  }
  .chronicle-paper {
    padding: 9px 10px;
  }
  .chronicle-event-title {
    font-size: 11px;
  }
  .chronicle-event-text {
    font-size: 13px;
    line-height: 1.6;
  }
  .chronicle-empty {
    margin-left: 42px;
    font-size: 12px;
  }
  .scroll-body {
    padding: 10px 12px;
    margin: -4px 5px;
  }
  .scroll-title {
    font-size: 16px;
  }
  .scroll-text {
    font-size: 13px;
    line-height: 1.5;
  }
  .inv-filter-group {
    flex-wrap: wrap;
    gap: 6px !important;
  }
  .filter-btn-large {
    width: 60px;
    height: 24px;
  }
  .filter-btn-text {
    font-size: 12px;
  }
  .panel-thought-bubble {
    display: none;
  }
  .portrait-thought-bubble {
    display: block;
    position: relative;
    width: 90%;
    margin: 10px auto 0;
    border-radius: 8px;
    padding: 8px 12px;
    box-shadow: -2px 4px 8px rgba(0,0,0,0.15);
  }
  .portrait-thought-bubble.expanded {
    width: 95%;
    z-index: 100;
  }
  .portrait-thought-bubble::after {
    content: '';
    position: absolute;
    top: -14px;
    left: 50%;
    right: auto;
    bottom: auto;
    transform: translateX(-50%);
    border-width: 0 8px 14px 8px;
    border-style: solid;
    border-color: transparent transparent #8c7356 transparent;
  }
  .portrait-thought-bubble::before {
    content: '';
    position: absolute;
    top: -10px;
    left: 50%;
    right: auto;
    bottom: auto;
    transform: translateX(-50%);
    border-width: 0 6px 11px 6px;
    border-style: solid;
    border-color: transparent transparent #fdf6e3 transparent;
  }
  
  .attributes-layout {
    display: flex;
    flex-direction: column;
    align-items: stretch;
    width: 100%;
    gap: 14px;
  }
  .attribute-portrait-panel {
    width: 100%;
    min-width: 0;
    overflow: visible;
  }
  .attribute-portrait-card {
    padding: 0;
  }
  .attribute-portrait-frame {
    height: 280px;
    max-height: 38vh;
  }
  .attribute-portrait-placeholder {
    font-size: 72px;
  }
  .attribute-portrait-name {
    font-size: 24px;
  }
  .attribute-portrait-title {
    font-size: 14px;
  }
  .attribute-portrait-tags {
    gap: 6px;
  }
  .attribute-meta-chip {
    font-size: 13px;
    padding: 4px 8px;
  }
  .attribute-portrait-vitals {
    gap: 8px;
  }
  .attribute-vital-chip {
    flex-basis: calc(50% - 8px);
    font-size: 13px;
    padding: 7px 8px;
  }
  .attribute-vital-chip.gold {
    flex-basis: 100%;
  }
  .attributes-side-panel {
    gap: 12px;
    padding-right: 0;
    overflow: visible;
  }
  .attributes-panel {
    width: 100%;
  }
  .info-panel {
    width: 100%;
  }
}

@media (max-width: 480px) {
  .items-grid {
    grid-template-columns: repeat(3, 1fr);
  }
  .equipment-grid {
    grid-template-columns: repeat(3, 1fr);
    gap: 10px 5px;
  }
  .equip-slot-wrapper .pixel-slot {
    transform: scale(1.0) !important;
  }
  .ts-detail-visual-icon {
    width: 48px;
    height: 48px;
    font-size: 24px;
  }
  .ts-detail-title {
    font-size: 18px;
  }
}
</style>
