// Renders the "All work" page from data/work-items.json.
// This is the starting point of the assignment: change anything you like.

const STATUS_LABELS = {
  todo: "To do",
  in_progress: "In progress",
  client_review: "Client review",
  blocked: "Blocked",
  done: "Done",
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function formatDue(iso) {
  const [, month, day] = iso.split("-").map(Number);
  return `${MONTHS[month - 1]} ${day}`;
}

function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

function renderRow(item, today) {
  const done = item.status === "done";
  const overdue = !done && item.due < today;
  return `
    <tr class="${done ? "is-done" : ""}">
      <td class="id">${escapeHtml(item.id)}</td>
      <td class="title">${escapeHtml(item.title)}</td>
      <td class="client">${escapeHtml(item.client)}</td>
      <td class="brand-cell">${escapeHtml(item.brand)}</td>
      <td class="type">${escapeHtml(item.type)}</td>
      <td><span class="status ${item.status === "todo" ? "todo" : done ? "done" : ""}">${STATUS_LABELS[item.status]}</span></td>
      <td><span class="priority ${item.priority}">${escapeHtml(item.priority)}</span></td>
      <td class="owners">${item.owners.map(escapeHtml).join(" · ")}</td>
      <td class="due ${overdue ? "is-overdue" : ""}">${formatDue(item.due)}</td>
    </tr>`;
}

// Calculate dashboard summary statistics
function calculateStats(items, today) {

  const total = items.length;

  // Work that is overdue and not completed
  const overdue = items.filter(item =>
    item.status !== "done" && item.due < today
  ).length;

  // Work currently in progress
  const inProgress = items.filter(item =>
    item.status === "in_progress"
  ).length;

  // Work that has been completed
  const completed = items.filter(item =>
    item.status === "done"
  ).length;

  return {
    total,
    overdue,
    inProgress,
    completed
  };
}

// Identify work that needs immediate attention
function getAttentionItems(items, today) {

  const attentionItems = items.filter(item => {

    // Ignore completed work
    if (item.status === "done") {
      return false;
    }

    const overdue = item.due < today;
    const blocked = item.status === "blocked";

    const highPriority =
      item.priority === "urgent" ||
      item.priority === "high";

    return overdue || blocked || highPriority;
  });

  // Sort items by urgency
  attentionItems.sort((a, b) => {

    const getScore = item => {
      let score = 0;

      if (item.due < today) score += 100;
      if (item.status === "blocked") score += 50;
      if (item.priority === "urgent") score += 40;
      if (item.priority === "high") score += 20;

      return score;
    };

    return getScore(b) - getScore(a);
  });

  return attentionItems;
}

// Display attention items on the dashboard
function renderAttentionItems(items, today) {

  const attentionItems = getAttentionItems(items, today);

  const countElement =
    document.getElementById("attention-count");

  const listElement =
    document.getElementById("attention-list");

  countElement.textContent = `${attentionItems.length} items`;

  // Handle empty state
  if (attentionItems.length === 0) {
    listElement.innerHTML = `
      <p class="empty-message">
        No urgent, blocked or overdue work. Everything looks good!
      </p>
    `;
    return;
  }

  // Display maximum six attention items
  listElement.innerHTML = attentionItems
    .slice(0, 6)
    .map(item => {

      const overdue = item.due < today;

      return `
        <article class="attention-item">

          <div class="attention-main">

            <h3>${escapeHtml(item.title)}</h3>

            <p>
              ${escapeHtml(item.client)}
              · ${item.owners.map(escapeHtml).join(", ")}
            </p>

          </div>

          <div class="attention-meta">

            <span class="status">
              ${escapeHtml(STATUS_LABELS[item.status])}
            </span>

            <span class="priority ${escapeHtml(item.priority)}">
              ${escapeHtml(item.priority)}
            </span>

            <span class="attention-due ${overdue ? "is-overdue" : ""}">
              ${overdue ? "Overdue" : "Due"}: ${formatDue(item.due)}
            </span>

          </div>

        </article>
      `;
    })
    .join("");
}

// Calculate and display production breakdown
function renderProductionBreakdown(items) {

  // Count items in each production status
  const counts = {
    todo: items.filter(item => item.status === "todo").length,
    inProgress: items.filter(item => item.status === "in_progress").length,
    review: items.filter(item => item.status === "client_review").length,
    blocked: items.filter(item => item.status === "blocked").length,
    done: items.filter(item => item.status === "done").length
  };

  const total = items.length;

  // Display total work items
  document.getElementById("production-total").textContent =
    `${total} work items`;

  // Display individual status counts
  document.getElementById("todo-count").textContent = counts.todo;
  document.getElementById("in-progress-count").textContent = counts.inProgress;
  document.getElementById("review-count").textContent = counts.review;
  document.getElementById("blocked-count").textContent = counts.blocked;
  document.getElementById("done-count").textContent = counts.done;

  // Calculate percentage for each status
  const getPercentage = count =>
    total === 0 ? 0 : (count / total) * 100;

  // Update the horizontal production breakdown bar
  document.getElementById("bar-todo").style.width =
    `${getPercentage(counts.todo)}%`;

  document.getElementById("bar-progress").style.width =
    `${getPercentage(counts.inProgress)}%`;

  document.getElementById("bar-review").style.width =
    `${getPercentage(counts.review)}%`;

  document.getElementById("bar-blocked").style.width =
    `${getPercentage(counts.blocked)}%`;

  document.getElementById("bar-done").style.width =
    `${getPercentage(counts.done)}%`;

  // Calculate overall completion percentage
  const completion = getPercentage(counts.done);

  document.getElementById("completion-percentage").textContent =
    `${completion.toFixed(1)}%`;

  document.getElementById("completion-bar").style.width =
    `${completion}%`;
}

async function main() {
  const res = await fetch("data/work-items.json");
  const { today, items } = await res.json();

// Calculate summary statistics
const stats = calculateStats(items, today);
// Display statistics in dashboard cards
document.getElementById("total-count").textContent = stats.total;
document.getElementById("overdue-count").textContent = stats.overdue;
document.getElementById("progress-count").textContent = stats.inProgress;
document.getElementById("completed-count").textContent = stats.completed;

// Display work requiring immediate attention
renderAttentionItems(items, today);
// Display production breakdown
renderProductionBreakdown(items);

  const clients = [...new Set(items.map((i) => i.client))];
  document.getElementById("subtitle").textContent = `${items.length} items across ${clients.length} clients`;
  document.getElementById("client-links").innerHTML = clients
    .map((c) => `<a class="nav-link" href="#">${escapeHtml(c)}</a>`)
    .join("");
  document.getElementById("rows").innerHTML = items.map((item) => renderRow(item, today)).join("");
}

main();
