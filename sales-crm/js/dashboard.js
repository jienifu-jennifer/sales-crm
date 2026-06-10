/**
 * Dashboard 模块 - 汇总数据看板
 */

const Dashboard = {
  charts: {},

  render() {
    const customers = Storage.getCustomers();
    const reports = Storage.getReports();
    const todos = Storage.getTodos();

    // 统计数据
    const thisWeekReports = this._thisWeek(reports);
    const totalTarget = customers.reduce((s, c) => s + (c.annualTarget || 0), 0);
    const totalProgress = customers.reduce((s, c) => s + (c.currentProgress || 0), 0);
    const wonAmount = customers.filter(c => c.stage === '成交').reduce((s, c) => s + (c.currentProgress || 0), 0);
    const activeDeals = customers.filter(c => ['需求挖掘', '方案确认', '商务谈判'].includes(c.stage)).length;
    const overdueContacts = customers.filter(c => {
      const d = daysDiff(c.lastContactDate);
      return d > 7 && c.stage !== '成交' && c.stage !== '流失';
    });

    // 日报统计
    const visitCount = thisWeekReports.filter(r => r.actionType === '拜访').length;
    const callCount = thisWeekReports.filter(r => r.actionType === '电话').length;
    const totalDuration = thisWeekReports.reduce((s, r) => s + (r.duration || 0), 0);

    const html = `
      <!-- 核心指标 -->
      <div class="grid grid-cols-2 gap-3 mb-4">
        <div class="stat-card bg-white rounded-xl shadow-sm">
          <p class="stat-value text-primary">${customers.length}</p>
          <p class="stat-label">客户总数</p>
        </div>
        <div class="stat-card bg-white rounded-xl shadow-sm">
          <p class="stat-value text-success">${wonAmount}</p>
          <p class="stat-label">已签单(万)</p>
        </div>
        <div class="stat-card bg-white rounded-xl shadow-sm">
          <p class="stat-value text-warning">${activeDeals}</p>
          <p class="stat-label">在跟商机</p>
        </div>
        <div class="stat-card bg-white rounded-xl shadow-sm">
          <p class="stat-value text-gray-700">${Math.round(totalProgress / Math.max(totalTarget, 1) * 100)}%</p>
          <p class="stat-label">总目标完成</p>
        </div>
      </div>

      <!-- 本周活动 -->
      <div class="card mb-4">
        <h3 class="font-semibold text-sm mb-3">本周活动</h3>
        <div class="grid grid-cols-3 gap-3 text-center">
          <div>
            <p class="text-xl font-bold text-primary">${thisWeekReports.length}</p>
            <p class="text-xs text-gray-500">跟进次数</p>
          </div>
          <div>
            <p class="text-xl font-bold text-primary">${visitCount}</p>
            <p class="text-xs text-gray-500">拜访</p>
          </div>
          <div>
            <p class="text-xl font-bold text-primary">${Math.round(totalDuration / 60 * 10) / 10}h</p>
            <p class="text-xs text-gray-500">总投入</p>
          </div>
        </div>
      </div>

      <!-- 客户漏斗 -->
      <div class="card mb-4">
        <h3 class="font-semibold text-sm mb-3">客户漏斗</h3>
        <div style="height: 200px; position: relative;">
          <canvas id="funnel-chart"></canvas>
        </div>
      </div>

      <!-- 客户分级分布 -->
      <div class="card mb-4">
        <h3 class="font-semibold text-sm mb-3">客户分级分布</h3>
        <div class="flex items-center gap-4">
          <div style="width: 120px; height: 120px;">
            <canvas id="grade-chart"></canvas>
          </div>
          <div class="flex-1 text-sm">
            ${['A', 'B', 'C'].map(g => {
              const count = customers.filter(c => c.grade === g).length;
              const amount = customers.filter(c => c.grade === g).reduce((s, c) => s + (c.annualTarget || 0), 0);
              return `<div class="flex justify-between py-1">
                <span class="flex items-center gap-1"><span class="w-2 h-2 rounded-full" style="background: ${g === 'A' ? '#dc2626' : g === 'B' ? '#d97706' : '#2563eb'}"></span>${g}级</span>
                <span class="text-gray-500">${count}家 / ${amount}万</span>
              </div>`;
            }).join('')}
          </div>
        </div>
      </div>

      <!-- 本周跟进趋势 -->
      <div class="card mb-4">
        <h3 class="font-semibold text-sm mb-3">近7天跟进趋势</h3>
        <div style="height: 180px;">
          <canvas id="trend-chart"></canvas>
        </div>
      </div>

      <!-- 需关注客户 -->
      ${overdueContacts.length > 0 ? `
        <div class="card mb-4 border-l-4 border-l-danger">
          <h3 class="font-semibold text-sm mb-2 text-danger">⚠ 超过7天未联系 (${overdueContacts.length})</h3>
          <div class="space-y-2">
            ${overdueContacts.map(c => {
              const d = daysDiff(c.lastContactDate);
              return `<div class="flex justify-between items-center text-sm py-1 border-b border-gray-50 last:border-0">
                <span class="font-medium">${esc(c.name)}</span>
                <span class="text-danger text-xs">${d}天未联系 · ${esc(c.stage)}</span>
              </div>`;
            }).join('')}
          </div>
        </div>
      ` : ''}

      <!-- 流失风险预警 -->
      ${customers.filter(c => c.churnRisk >= 50 && c.stage !== '成交' && c.stage !== '流失').length > 0 ? `
        <div class="card mb-4 border-l-4 border-l-warning">
          <h3 class="font-semibold text-sm mb-2 text-warning">🔥 流失风险预警</h3>
          <div class="space-y-2">
            ${customers.filter(c => c.churnRisk >= 50 && c.stage !== '成交' && c.stage !== '流失').map(c => `
              <div class="flex justify-between items-center text-sm py-1 border-b border-gray-50 last:border-0">
                <span class="font-medium">${esc(c.name)}</span>
                <span class="text-warning text-xs">风险 ${c.churnRisk}% · ${esc(c.riskSignal || '')}</span>
              </div>
            `).join('')}
          </div>
        </div>
      ` : ''}

      <!-- 快捷操作 -->
      <div class="card mb-4 bg-primary-light border-0">
        <h3 class="font-semibold text-sm mb-2 text-primary">数据管理</h3>
        <div class="flex gap-2">
          <button class="btn btn-secondary text-xs flex-1" onclick="Dashboard.exportData()">📥 导出数据</button>
          <button class="btn btn-secondary text-xs flex-1" onclick="Dashboard.importData()">📤 导入数据</button>
          <button class="btn btn-danger text-xs flex-1" onclick="Dashboard.clearData()">🗑 清空</button>
        </div>
      </div>

      <div style="height: 80px;"></div>
    `;
    document.getElementById('main-content').innerHTML = html;

    // 延迟渲染图表，确保DOM已插入
    setTimeout(() => this._renderCharts(customers, reports), 50);
  },

  _renderCharts(customers, reports) {
    // 漏斗数据
    const stages = ['初步接触', '需求挖掘', '方案确认', '商务谈判', '成交'];
    const stageCounts = stages.map(s => customers.filter(c => c.stage === s).length);

    const funnelCtx = document.getElementById('funnel-chart');
    if (funnelCtx) {
      if (this.charts.funnel) this.charts.funnel.destroy();
      this.charts.funnel = new Chart(funnelCtx, {
        type: 'bar',
        data: {
          labels: stages,
          datasets: [{
            label: '客户数',
            data: stageCounts,
            backgroundColor: ['#9ca3af', '#3b82f6', '#f59e0b', '#db2777', '#10b981'],
            borderRadius: 6,
          }]
        },
        options: {
          indexAxis: 'y',
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false } },
          scales: {
            x: { beginAtZero: true, ticks: { stepSize: 1 } },
            y: { grid: { display: false } }
          }
        }
      });
    }

    // 分级饼图
    const gradeCtx = document.getElementById('grade-chart');
    if (gradeCtx) {
      if (this.charts.grade) this.charts.grade.destroy();
      const gradeData = ['A', 'B', 'C'].map(g => customers.filter(c => c.grade === g).length);
      this.charts.grade = new Chart(gradeCtx, {
        type: 'doughnut',
        data: {
          labels: ['A级', 'B级', 'C级'],
          datasets: [{
            data: gradeData,
            backgroundColor: ['#dc2626', '#d97706', '#2563eb'],
            borderWidth: 0,
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false } },
          cutout: '65%'
        }
      });
    }

    // 近7天趋势
    const trendCtx = document.getElementById('trend-chart');
    if (trendCtx) {
      if (this.charts.trend) this.charts.trend.destroy();
      const dates = [];
      const counts = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const ds = fmtDate(d);
        dates.push(ds.slice(5)); // 显示 MM-DD
        counts.push(reports.filter(r => r.date === ds).length);
      }
      this.charts.trend = new Chart(trendCtx, {
        type: 'line',
        data: {
          labels: dates,
          datasets: [{
            label: '跟进次数',
            data: counts,
            borderColor: '#2563eb',
            backgroundColor: 'rgba(37, 99, 235, 0.1)',
            fill: true,
            tension: 0.4,
            pointRadius: 4,
            pointBackgroundColor: '#2563eb',
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false } },
          scales: {
            x: { grid: { display: false } },
            y: { beginAtZero: true, ticks: { stepSize: 1 } }
          }
        }
      });
    }
  },

  _thisWeek(items) {
    const today = new Date();
    const dayOfWeek = today.getDay() || 7;
    const monday = new Date(today);
    monday.setDate(today.getDate() - dayOfWeek + 1);
    monday.setHours(0, 0, 0, 0);
    return items.filter(item => {
      const d = new Date(item.date || item.createdAt);
      return d >= monday;
    });
  },

  exportData() {
    const data = Storage.exportAll();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `销售数据备份_${todayStr()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    app.showToast('数据已导出');
  },

  importData() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        try {
          const data = JSON.parse(ev.target.result);
          if (confirm(`确认导入？这将覆盖当前所有数据（${data.customers?.length || 0}客户, ${data.reports?.length || 0}日报）`)) {
            Storage.importAll(data);
            this.render();
            app.showToast('导入成功');
          }
        } catch {
          app.showToast('文件格式错误');
        }
      };
      reader.readAsText(file);
    };
    input.click();
  },

  clearData() {
    if (confirm('⚠️ 确定清空所有数据？此操作不可恢复！')) {
      Storage.clearAll();
      location.reload();
    }
  }
};
