// ---------- Helpers ----------
function getData(key){
  return JSON.parse(localStorage.getItem(key)) || [];
}

function setData(key, data){
  localStorage.setItem(key, JSON.stringify(data));
}

function showMsg(msg){
  alert(msg);
}

// ---------- Dark Mode ----------
function initTheme(){
  const theme = localStorage.getItem("theme") || "light";
  if(theme === "dark") document.body.classList.add("dark");
}

function toggleTheme(){
  document.body.classList.toggle("dark");
  localStorage.setItem("theme", document.body.classList.contains("dark") ? "dark" : "light");
}

// ---------- Generate Complaint ID ----------
function generateComplaintId(){
  const num = Math.floor(100000 + Math.random() * 900000);
  return "CMP" + num;
}

// ---------- Image to Base64 (store preview in LocalStorage) ----------
function fileToBase64(file){
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

// ---------- Image Preview ----------
async function previewImage(){
  const fileInput = document.getElementById("c_photo");
  const previewBox = document.getElementById("previewBox");
  const previewImg = document.getElementById("previewImg");

  if(!fileInput || !fileInput.files[0]) {
    if(previewBox) previewBox.style.display = "none";
    return;
  }

  const img64 = await fileToBase64(fileInput.files[0]);
  previewImg.src = img64;
  previewBox.style.display = "flex";
}

// ---------- Report Complaint ----------
async function submitComplaint(event){
  event.preventDefault();

  const complaints = getData("complaints");

  const fileInput = document.getElementById("c_photo");
  let photo64 = "";

  if(fileInput.files[0]){
    photo64 = await fileToBase64(fileInput.files[0]);
  }

  const complaint = {
    id: generateComplaintId(),
    createdAt: new Date().toLocaleString(),
    name: document.getElementById("c_name").value.trim(),
    phone: document.getElementById("c_phone").value.trim(),
    category: document.getElementById("c_category").value,
    location: document.getElementById("c_location").value.trim(),
    description: document.getElementById("c_desc").value.trim(),
    urgency: document.getElementById("c_urgency").value,
    status: "pending",
    photo: photo64
  };

  complaints.unshift(complaint);
  setData("complaints", complaints);

  event.target.reset();
  const previewBox = document.getElementById("previewBox");
  if(previewBox) previewBox.style.display = "none";

  showMsg(`Complaint Submitted!\nYour Complaint ID: ${complaint.id}`);
}

// ---------- Track Complaint ----------
function trackComplaint(){
  const input = document.getElementById("trackId").value.trim().toUpperCase();
  const box = document.getElementById("trackResult");

  const complaints = getData("complaints");
  const found = complaints.find(c => c.id === input);

  if(!box) return;

  if(!found){
    box.innerHTML = `<div class="card"><h2>Not Found</h2><p>No complaint found with ID: <b>${input}</b></p></div>`;
    return;
  }

  box.innerHTML = `
    <div class="card">
      <h2>Complaint Status</h2>
      <p><b>ID:</b> ${found.id}</p>
      <p><b>Status:</b> <span class="badge ${found.status}">
        ${found.status.toUpperCase()}
      </span></p>
      <p><b>Category:</b> ${found.category}</p>
      <p><b>Location:</b> ${found.location}</p>
      <p><b>Created:</b> ${found.createdAt}</p>
      <p><b>Description:</b> ${found.description}</p>
      ${found.photo ? `<div class="preview" style="display:flex;margin-top:10px">
        <img src="${found.photo}" alt="Photo">
        <small>Uploaded proof image</small>
      </div>` : `<small>No photo uploaded</small>`}
    </div>
  `;
}

// ---------- Admin Render ----------
function loadAdmin(){
  renderComplaints();
}

function renderComplaints(){
  const complaints = getData("complaints");
  const tbody = document.getElementById("complaintBody");

  const search = (document.getElementById("searchText")?.value || "").toLowerCase();
  const filterCategory = document.getElementById("filterCategory")?.value || "ALL";
  const filterStatus = document.getElementById("filterStatus")?.value || "ALL";

  if(!tbody) return;

  const filtered = complaints.filter(c => {
    const searchOk =
      c.id.toLowerCase().includes(search) ||
      c.name.toLowerCase().includes(search) ||
      c.phone.toLowerCase().includes(search) ||
      c.location.toLowerCase().includes(search);

    const catOk = filterCategory === "ALL" ? true : c.category === filterCategory;
    const statusOk = filterStatus === "ALL" ? true : c.status === filterStatus;

    return searchOk && catOk && statusOk;
  });

  tbody.innerHTML = "";

  filtered.forEach((c, i) => {
    tbody.innerHTML += `
      <tr>
        <td>${i+1}</td>
        <td>${c.id}</td>
        <td>${c.category}</td>
        <td>${c.location}</td>
        <td><span class="badge ${c.status}">${c.status.toUpperCase()}</span></td>
        <td>${c.createdAt}</td>
        <td>
          <select onchange="updateStatus('${c.id}', this.value)">
            <option value="pending" ${c.status==="pending"?"selected":""}>Pending</option>
            <option value="progress" ${c.status==="progress"?"selected":""}>In Progress</option>
            <option value="resolved" ${c.status==="resolved"?"selected":""}>Resolved</option>
          </select>
        </td>
        <td>
          <button class="dangerBtn" onclick="deleteComplaint('${c.id}')">Delete</button>
        </td>
      </tr>
    `;
  });

  if(filtered.length === 0){
    tbody.innerHTML = `<tr><td colspan="8">No complaints found.</td></tr>`;
  }
}

// ---------- Update Status ----------
function updateStatus(id, newStatus){
  const complaints = getData("complaints");
  const index = complaints.findIndex(c => c.id === id);
  if(index === -1) return;

  complaints[index].status = newStatus;
  setData("complaints", complaints);
  renderComplaints();
}

// ---------- Delete Complaint ----------
function deleteComplaint(id){
  if(!confirm("Delete this complaint?")) return;

  const complaints = getData("complaints");
  const updated = complaints.filter(c => c.id !== id);
  setData("complaints", updated);
  renderComplaints();
  showMsg(" Complaint Deleted!");
}

// ---------- Clear All ----------
function clearAll(){
  if(confirm("Clear ALL complaints data?")){
    localStorage.removeItem("complaints");
    showMsg(" All complaints cleared!");
    location.reload();
  }
}
// ---------- Admin Auth (Frontend Only) ----------
const ADMIN_USERNAME = "admin";
const ADMIN_PASSWORD = "admin@123";

function adminLogin(event){
  event.preventDefault();

  const u = document.getElementById("adminUser").value.trim();
  const p = document.getElementById("adminPass").value.trim();

  if(u === ADMIN_USERNAME && p === ADMIN_PASSWORD){
    localStorage.setItem("adminLoggedIn", "true");
    showMsg(" Login Successful!");
    window.location.href = "admin.html";
  } else {
    showMsg(" Invalid Username or Password!");
  }
}

function checkAdminAccess(){
  const loggedIn = localStorage.getItem("adminLoggedIn");
  if(loggedIn !== "true"){
    // redirect to login page
    window.location.href = "login.html";
  }
}

function adminLogout(){
  localStorage.removeItem("adminLoggedIn");
  showMsg(" Logged out successfully!");
  window.location.href = "login.html";
}

