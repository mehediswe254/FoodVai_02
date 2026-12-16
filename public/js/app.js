// FoodVai frontend: Node.js + Express + MySQL API integration
const API_BASE = "/api";
const getToken = () => localStorage.getItem("foodvai-token");
const getCurrentUser = () => {
    try { return JSON.parse(localStorage.getItem("foodvai-user") || "null"); }
    catch { return null; }
};

async function apiRequest(endpoint, options = {}) {
    const headers = { "Content-Type": "application/json", ...(options.headers || {}) };
    if (getToken()) headers.Authorization = `Bearer ${getToken()}`;
    const response = await fetch(`${API_BASE}${endpoint}`, { ...options, headers });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(payload.message || "Request failed. Please try again.");
    return payload;
}

function showNotice(message) { alert(message); }

// Nearby alert preferences for existing NGO and Volunteer accounts.
const nearbySettingsForm = document.getElementById("nearbySettingsForm");
if (nearbySettingsForm && getToken()) {
    apiRequest("/auth/me").then(profile => {
        nearbySettingsForm.elements.serviceArea.value = profile.service_area || "";
        nearbySettingsForm.elements.latitude.value = profile.latitude ?? "";
        nearbySettingsForm.elements.longitude.value = profile.longitude ?? "";
        nearbySettingsForm.elements.notificationRadiusKm.value = String(profile.notification_radius_km || 10);
        nearbySettingsForm.elements.notificationsEnabled.checked = !!profile.notifications_enabled;
    }).catch(error => showNotice(error.message));
    document.getElementById("nearbyProfileLocationBtn")?.addEventListener("click", () => {
        if (!navigator.geolocation) return showNotice("Location is not supported by this browser.");
        navigator.geolocation.getCurrentPosition(position => {
            nearbySettingsForm.elements.latitude.value = position.coords.latitude.toFixed(7);
            nearbySettingsForm.elements.longitude.value = position.coords.longitude.toFixed(7);
            showNotice("Location added.");
        }, () => showNotice("Could not access location. You can enter your service area manually."), { enableHighAccuracy: true, timeout: 10000 });
    });
    nearbySettingsForm.addEventListener("submit", async event => {
        event.preventDefault();
        const data = Object.fromEntries(new FormData(nearbySettingsForm).entries());
        data.notificationsEnabled = nearbySettingsForm.elements.notificationsEnabled.checked;
        try { const result = await apiRequest("/auth/nearby-settings", { method: "PATCH", body: JSON.stringify(data) }); showNotice(result.message); }
        catch (error) { showNotice(error.message); }
    });
}

// Mobile navigation
const menuToggle = document.getElementById("menuToggle");
const navLinks = document.getElementById("navLinks");
if (menuToggle && navLinks) {
    menuToggle.addEventListener("click", () => navLinks.classList.toggle("show"));
    navLinks.querySelectorAll("a").forEach(a =>
        a.addEventListener("click", () => navLinks.classList.remove("show"))
    );
}

// English / Bangla switcher
const languageBtn = document.getElementById("languageBtn");
let currentLanguage = localStorage.getItem("foodvai-language") || "en";
function changeLanguage(language) {
    currentLanguage = language;
    document.querySelectorAll("[data-en][data-bn]").forEach(el => {
        el.innerHTML = el.getAttribute(`data-${language}`);
    });
    document.body.classList.toggle("bangla-font", language === "bn");
    if (languageBtn) languageBtn.textContent = language === "en" ? "বাংলা" : "English";
    document.documentElement.lang = language;
    localStorage.setItem("foodvai-language", language);
}
if (languageBtn) {
    languageBtn.addEventListener("click", () => changeLanguage(currentLanguage === "en" ? "bn" : "en"));
    changeLanguage(currentLanguage);
}

// Registration
const registerForm = document.getElementById("registerForm");
if (registerForm) {
    const roleSelect = registerForm.querySelector('[name="role"]');
    const serviceFields = document.getElementById("serviceAreaFields");
    const serviceAreaInput = registerForm.querySelector('[name="serviceArea"]');
    const syncServiceFields = () => {
        const needsArea = ["ngo", "volunteer"].includes(roleSelect?.value);
        if (serviceFields) serviceFields.hidden = !needsArea;
        if (serviceAreaInput) serviceAreaInput.required = needsArea;
    };
    roleSelect?.addEventListener("change", syncServiceFields);
    syncServiceFields();
    document.getElementById("profileLocationBtn")?.addEventListener("click", () => {
        if (!navigator.geolocation) return showNotice("Location is not supported by this browser.");
        navigator.geolocation.getCurrentPosition(position => {
            document.getElementById("profileLatitude").value = position.coords.latitude.toFixed(7);
            document.getElementById("profileLongitude").value = position.coords.longitude.toFixed(7);
            showNotice("Location added to your profile.");
        }, () => showNotice("Could not access location. You can enter the service area manually."), { enableHighAccuracy: true, timeout: 10000 });
    });
    registerForm.addEventListener("submit", async event => {
        event.preventDefault();
        if (!registerForm.reportValidity()) return;
        const data = Object.fromEntries(new FormData(registerForm).entries());
        if (data.password !== data.confirmPassword) return showNotice("Passwords do not match.");
        delete data.confirmPassword;
        try {
            const result = await apiRequest("/auth/register", { method: "POST", body: JSON.stringify(data) });
            showNotice(result.message);
            window.location.href = "login.html";
        } catch (error) { showNotice(error.message); }
    });
}

// Login
const loginForm = document.getElementById("loginForm");
if (loginForm) {
    loginForm.addEventListener("submit", async event => {
        event.preventDefault();
        if (!loginForm.reportValidity()) return;
        const data = Object.fromEntries(new FormData(loginForm).entries());
        try {
            const result = await apiRequest("/auth/login", { method: "POST", body: JSON.stringify(data) });
            localStorage.setItem("foodvai-token", result.token);
            localStorage.setItem("foodvai-user", JSON.stringify(result.user));
            const destinations = {
                food_provider: "food-donation.html",
                ngo: "ngo-dashboard.html",
                volunteer: "volunteer-dashboard.html",
                admin: "admin-dashboard.html"
            };
            window.location.href = destinations[result.user.role] || "index.html";
        } catch (error) { showNotice(error.message); }
    });
}

// Food donation submission
const donationForm = document.getElementById("donationForm");
if (donationForm) {
    donationForm.addEventListener("submit", async event => {
        event.preventDefault();
        if (!donationForm.reportValidity()) return;
        if (!getToken()) {
            showNotice("Please login as a Food Provider before submitting a donation.");
            window.location.href = "login.html";
            return;
        }
        const data = Object.fromEntries(new FormData(donationForm).entries());
        try {
            const result = await apiRequest("/donations", { method: "POST", body: JSON.stringify(data) });
            showNotice(result.message);
            donationForm.reset();
        } catch (error) { showNotice(error.message); }
    });
}

// Dynamic homepage impact numbers from MySQL
async function loadImpactData() {
    const targets = {
        totalDonations: ["impactDonations", "heroDonations"],
        peopleHelped: ["impactPeople", "heroPeople"],
        ngoPartners: ["impactNgos", "heroNgos"],
        volunteers: ["impactVolunteers"]
    };
    try {
        const data = await apiRequest("/impact");
        Object.entries(targets).forEach(([key, ids]) => {
            ids.forEach(id => {
                const element = document.getElementById(id);
                if (element) element.textContent = Number(data[key] || 0).toLocaleString();
            });
        });
    } catch (error) {
        console.error("Impact data could not be loaded:", error.message);
    }
}
if (document.getElementById("impactDonations") || document.getElementById("heroDonations")) {
    loadImpactData();
    window.setInterval(loadImpactData, 30000);
}

// Food search/filter on the current prototype listing.
const foodSearch = document.getElementById("foodSearch");
const categoryFilter = document.getElementById("categoryFilter");
function filterFood() {
    const query = (foodSearch?.value || "").toLowerCase();
    const category = categoryFilter?.value || "all";
    document.querySelectorAll("#foodGrid .food-card").forEach(card => {
        const matchesText = card.innerText.toLowerCase().includes(query);
        const matchesCategory = category === "all" || card.dataset.category === category;
        card.style.display = matchesText && matchesCategory ? "" : "none";
    });
}
if (foodSearch) foodSearch.addEventListener("input", filterFood);
if (categoryFilter) categoryFilter.addEventListener("change", filterFood);

// Logout links clear the locally stored login session.
document.querySelectorAll('a[href="login.html"]').forEach(link => {
    if (/logout/i.test(link.textContent)) {
        link.addEventListener("click", () => {
            localStorage.removeItem("foodvai-token");
            localStorage.removeItem("foodvai-user");
        });
    }
});

// FoodVai 2.0 — FoodRadar, requests, pickups, rewards, notifications and FoodAI.
const moneyDate = value => value ? new Date(value).toLocaleString() : "Deadline not set";
const safeText = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const currentUser = getCurrentUser;
const requireRole = role => { const u=currentUser(); if(!getToken()||!u){showNotice("Please login to continue.");location.href="login.html";return false;} if(role&&u.role!==role){showNotice("Please login with the correct account type.");return false;} return true; };

async function loadFoodListings(){
 const grid=document.getElementById("foodGrid"); if(!grid)return;
 try{let rows=await apiRequest("/donations");const targetDonationId=new URLSearchParams(location.search).get("id");if(targetDonationId)rows=rows.filter(d=>String(d.id)===targetDonationId);grid.innerHTML=rows.length?rows.map(d=>`<article class="food-card" data-category="${safeText(d.category)}"><div class="food-emoji ${d.category==="fruit"?"fruit-bg":d.category==="bakery"?"bakery-bg":"meals-bg"}">${d.category==="fruit"?"🍎":d.category==="bakery"?"🥖":d.category==="meals"?"🍲":"🥫"}</div><div class="food-card-body"><span class="status ${safeText(d.status)}">${safeText(d.status.replaceAll("_"," "))}</span><h3>${safeText(d.foodName)}</h3><p>📍 ${safeText(d.pickupAddress)}</p><p>Quantity: ${safeText(d.quantity)}</p><small>Collect before ${moneyDate(d.deadline)}</small><button class="btn btn-blue full" data-request-food="${d.id}">Request Food →</button></div></article>`).join(""):`<div class="empty-state">${targetDonationId ? "This donation is no longer available or has expired." : "No approved donations are available right now. Please check again soon."}</div>`;
 grid.querySelectorAll("[data-request-food]").forEach(b=>b.addEventListener("click",async()=>{if(!requireRole("ngo"))return;const requestedQuantity=prompt("How much food does your NGO need?","Full quantity");if(requestedQuantity===null)return;try{const r=await apiRequest(`/donations/${b.dataset.requestFood}/request`,{method:"POST",body:JSON.stringify({requestedQuantity})});showNotice(r.message);}catch(e){showNotice(e.message);}}));
 }catch(e){grid.innerHTML=`<div class="empty-state">Could not load donations: ${safeText(e.message)}</div>`;}
}
loadFoodListings();

async function loadFoodRadar(){
 const list=document.getElementById("radarList");if(!list)return;
 let map=null,markers=[];
 if(window.L&&document.getElementById("foodMap")){map=L.map("foodMap").setView([23.8103,90.4125],11);L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",{attribution:"&copy; OpenStreetMap contributors"}).addTo(map);}
 const render=async()=>{try{const rows=await apiRequest("/donations");list.innerHTML=rows.length?rows.map(d=>`<article class="radar-item"><div class="pill-row"><span class="pill">${safeText(d.category)}</span><span class="status ${safeText(d.status)}">${safeText(d.status.replaceAll("_"," "))}</span></div><h3>${safeText(d.foodName)}</h3><p>📦 ${safeText(d.quantity)}</p><p>📍 ${safeText(d.pickupAddress)}</p><p class="muted-small">Collect by ${moneyDate(d.deadline)}</p>${d.safetyNotes?`<p class="muted-small">Handling: ${safeText(d.safetyNotes)}</p>`:""}<div class="action-row"><a class="btn btn-outline small-btn" href="food-details.html?id=${d.id}">View details</a>${currentUser()?.role==="ngo"?`<button class="btn btn-blue small-btn" data-radar-request="${d.id}">Request food</button>`:""}</div></article>`).join(""):`<div class="empty-state">No active rescue posts right now.</div>`;
 if(map){markers.forEach(m=>map.removeLayer(m));markers=[];rows.filter(d=>d.latitude&&d.longitude).forEach(d=>{const m=L.marker([d.latitude,d.longitude]).addTo(map).bindPopup(`<b>${safeText(d.foodName)}</b><br>${safeText(d.quantity)}<br>${safeText(d.pickupAddress)}`);markers.push(m);});if(markers.length)map.fitBounds(L.featureGroup(markers).getBounds().pad(.15));}
 list.querySelectorAll("[data-radar-request]").forEach(b=>b.addEventListener("click",async()=>{if(!requireRole("ngo"))return;try{const r=await apiRequest(`/donations/${b.dataset.radarRequest}/request`,{method:"POST",body:JSON.stringify({requestedQuantity:"Full quantity"})});showNotice(r.message);render();}catch(e){showNotice(e.message);}}));
 }catch(e){list.innerHTML=`<div class="empty-state">${safeText(e.message)}</div>`;}};
 await render();window.setInterval(render,30000);document.getElementById("radarRefresh")?.addEventListener("click",render);
 document.getElementById("radarLocate")?.addEventListener("click",()=>{if(!navigator.geolocation)return showNotice("Location is not supported by this browser.");navigator.geolocation.getCurrentPosition(pos=>{map?.setView([pos.coords.latitude,pos.coords.longitude],14);L.circleMarker([pos.coords.latitude,pos.coords.longitude],{radius:8}).addTo(map).bindPopup("Your approximate location").openPopup();},()=>showNotice("Could not access your location. You can still browse the list."));});
}
loadFoodRadar();

async function loadNotifications(){const host=document.getElementById("notificationList");if(!host)return;if(!requireRole())return;try{const rows=await apiRequest("/notifications");host.innerHTML=rows.length?rows.map(n=>`<article class="notice-item ${n.is_read?"":"unread"}"><div><b>${safeText(n.title)}</b><p>${safeText(n.message)}</p><small class="muted-small">${moneyDate(n.created_at)}</small></div>${n.link?`<a class="text-link" href="${safeText(n.link)}">Open</a>`:""}</article>`).join(""):`<div class="empty-state">You are all caught up. New updates will appear here.</div>`;}catch(e){host.innerHTML=`<div class="empty-state">${safeText(e.message)}</div>`;}}
loadNotifications();
document.getElementById("markNotificationsRead")?.addEventListener("click",async()=>{try{await apiRequest("/notifications/read-all",{method:"PATCH"});loadNotifications();}catch(e){showNotice(e.message);}});

async function loadNgoRequests(){const host=document.getElementById("ngoRequestRows");if(!host)return;if(!requireRole("food_provider"))return;try{const rows=await apiRequest("/requests");host.innerHTML=rows.length?rows.map(r=>`<tr><td>${safeText(r.food_name)}</td><td>${safeText(r.ngo_name)}</td><td>${safeText(r.requested_quantity)}</td><td>${safeText(r.status)}</td><td>${r.status==="pending"?`<button class="btn btn-blue small-btn" data-request-action="accepted" data-id="${r.id}">Accept</button> <button class="btn btn-outline small-btn" data-request-action="rejected" data-id="${r.id}">Decline</button>`:"—"}</td></tr>`).join(""):`<tr><td colspan="5">No requests yet.</td></tr>`;host.querySelectorAll("[data-request-action]").forEach(b=>b.addEventListener("click",async()=>{try{const r=await apiRequest(`/requests/${b.dataset.id}`,{method:"PATCH",body:JSON.stringify({status:b.dataset.requestAction})});showNotice(r.message);loadNgoRequests();}catch(e){showNotice(e.message);}}));}catch(e){host.innerHTML=`<tr><td colspan="5">${safeText(e.message)}</td></tr>`;}}
loadNgoRequests();

async function loadTasks(){const host=document.getElementById("taskRows");if(!host)return;if(!requireRole("volunteer"))return;try{const rows=await apiRequest("/tasks");host.innerHTML=rows.length?rows.map(t=>`<article class="task"><div class="task-icon">🚚</div><div class="task-info"><b>${safeText(t.food_name)} · ${safeText(t.quantity)}</b><p>Pickup: ${safeText(t.pickup_address)}</p><small>Deadline: ${moneyDate(t.deadline)} · Status: ${safeText(t.status)}</small><div class="action-row">${t.status==="open"?`<button class="btn btn-blue small-btn" data-claim-task="${t.id}">Claim pickup</button>`:""}${t.status==="assigned"?`<button class="btn btn-outline small-btn" data-task-status="picked_up" data-id="${t.id}">Picked up</button>`:""}${t.status==="picked_up"?`<button class="btn btn-outline small-btn" data-task-status="on_the_way" data-id="${t.id}">On the way</button>`:""}${t.status==="on_the_way"?`<button class="btn btn-blue small-btn" data-task-status="delivered" data-id="${t.id}">Delivered</button>`:""}</div></div><span class="status ${safeText(t.status)}">${safeText(t.status.replaceAll("_"," "))}</span></article>`).join(""):`<div class="empty-state">No pickup tasks available yet.</div>`;host.querySelectorAll("[data-claim-task]").forEach(b=>b.addEventListener("click",async()=>{try{const r=await apiRequest(`/tasks/${b.dataset.claimTask}/claim`,{method:"POST",body:"{}"});showNotice(r.message);loadTasks();}catch(e){showNotice(e.message);}}));host.querySelectorAll("[data-task-status]").forEach(b=>b.addEventListener("click",async()=>{try{const r=await apiRequest(`/tasks/${b.dataset.id}/status`,{method:"PATCH",body:JSON.stringify({status:b.dataset.taskStatus})});showNotice(r.message);loadTasks();}catch(e){showNotice(e.message);}}));}catch(e){host.innerHTML=`<div class="empty-state">${safeText(e.message)}</div>`;}}
loadTasks();

async function loadAdmin(){const host=document.getElementById("adminPendingRows");if(!host)return;if(!requireRole("admin"))return;try{const data=await apiRequest("/admin/overview");Object.entries(data.stats).forEach(([k,v])=>{const el=document.querySelector(`[data-admin-stat="${k}"]`);if(el)el.textContent=Number(v).toLocaleString();});host.innerHTML=data.pending.length?data.pending.map(d=>`<tr><td>${safeText(d.food_name)}</td><td>${safeText(d.donor_name)}</td><td>${safeText(d.quantity)}</td><td>${moneyDate(d.deadline)}</td><td><button class="btn btn-blue small-btn" data-moderate="approved" data-id="${d.id}">Approve</button> <button class="btn btn-outline small-btn" data-moderate="rejected" data-id="${d.id}">Reject</button></td></tr>`).join(""):`<tr><td colspan="5">No pending donations.</td></tr>`;host.querySelectorAll("[data-moderate]").forEach(b=>b.addEventListener("click",async()=>{try{const r=await apiRequest(`/admin/donations/${b.dataset.id}`,{method:"PATCH",body:JSON.stringify({status:b.dataset.moderate})});showNotice(r.message);loadAdmin();}catch(e){showNotice(e.message);}}));const users=document.getElementById("adminUserRows");if(users){users.innerHTML=data.users.map(u=>`<tr><td>${safeText(u.name)}</td><td>${safeText(u.email)}</td><td>${safeText(u.role.replaceAll("_"," "))}</td><td>${u.is_verified?"Verified":"Unverified"}</td><td>${u.is_verified?"—":`<button class="btn btn-blue small-btn" data-verify-user="${u.id}">Verify</button>`}</td></tr>`).join("");users.querySelectorAll("[data-verify-user]").forEach(b=>b.addEventListener("click",async()=>{try{const r=await apiRequest(`/admin/users/${b.dataset.verifyUser}/verify`,{method:"PATCH",body:"{}"});showNotice(r.message);loadAdmin();}catch(e){showNotice(e.message);}}));}}catch(e){host.innerHTML=`<tr><td colspan="5">${safeText(e.message)}</td></tr>`;}}
loadAdmin();

async function loadRewards(){const points=document.getElementById("rewardPoints"),events=document.getElementById("rewardEvents");if(!points&&!events)return;if(!getToken()){if(events)events.innerHTML='<div class="empty-state">Please login to see your personal points and history.</div>';return;}if(!requireRole())return;try{const r=await apiRequest("/rewards");if(points)points.textContent=Number(r.points).toLocaleString();const month=document.getElementById("monthlyPoints"),year=document.getElementById("yearlyPoints"),mr=document.getElementById("monthlyRank"),yr=document.getElementById("yearlyRank");if(month)month.textContent=Number(r.monthlyPoints).toLocaleString();if(year)year.textContent=Number(r.yearlyPoints).toLocaleString();if(mr)mr.textContent=r.monthlyRank?`Monthly rank #${r.monthlyRank}`:"Not ranked yet";if(yr)yr.textContent=r.yearlyRank?`Yearly rank #${r.yearlyRank}`:"Not ranked yet";if(events)events.innerHTML=r.events.map(e=>`<div class="notice-item points-event"><div><b>${Number(e.points)>0?"+":""}${Number(e.points).toLocaleString()} pts</b><span>${safeText(e.reason)}</span></div><small>${moneyDate(e.created_at)}</small></div>`).join("")||'<div class="empty-state">No points have been recorded yet. Complete an eligible activity to earn your first points.</div>';}catch(e){if(events)events.innerHTML=`<div class="empty-state">${safeText(e.message)}</div>`;}}
loadRewards();
async function loadLeaderboard(){
 const host=document.getElementById("leaderboard");if(!host)return;
 const period=document.getElementById("leaderboardPeriod")?.value||"monthly";
 const category=document.getElementById("leaderboardCategory")?.value||"donor";
 host.innerHTML='<div class="empty-state">Calculating verified points…</div>';
 try{
  const result=await apiRequest(`/leaderboard?period=${encodeURIComponent(period)}&category=${encodeURIComponent(category)}`);
  const rows=result.top||[];
  const medals=["🥇","🥈","🥉"],labels=["1st Place","2nd Place","3rd Place"];
  host.innerHTML=rows.length?rows.map((u,i)=>`<article class="leader-podium-card rank-${i+1}"><div class="leader-rank">${medals[i]}<span>${labels[i]}</span></div><div class="leader-person"><strong>${safeText(u.name)}</strong><span>${safeText(({food_provider:"Best Donor",ngo:"Best NGO",volunteer:"Best Volunteer"})[u.role]||u.role)}</span></div><div class="leader-points"><strong>${Number(u.points).toLocaleString()}</strong><span>POINTS</span></div></article>`).join(""):'<div class="empty-state">No verified points recorded for this category and period yet. Rankings will appear when members complete eligible activities.</div>';
 }catch(e){host.innerHTML=`<div class="empty-state">${safeText(e.message)}</div>`;}
}
document.getElementById("leaderboardPeriod")?.addEventListener("change",loadLeaderboard);
document.getElementById("leaderboardCategory")?.addEventListener("change",loadLeaderboard);
loadLeaderboard();

const foodAiHistory=[];
const foodAiForm=document.getElementById("foodAiForm");
const foodAiQuestion=document.getElementById("foodAiQuestion");
const foodAiAnswer=document.getElementById("foodAiAnswer");
function addFoodAiMessage(text,kind){if(!foodAiAnswer)return;const item=document.createElement("div");item.className=`foodai-message ${kind==="user"?"foodai-user-message":"foodai-assistant-message"}`;item.textContent=text;foodAiAnswer.appendChild(item);foodAiAnswer.scrollTop=foodAiAnswer.scrollHeight;return item;}
document.querySelectorAll("[data-foodai-prompt]").forEach(button=>button.addEventListener("click",()=>{if(foodAiQuestion){foodAiQuestion.value=button.dataset.foodaiPrompt||"";foodAiQuestion.focus();foodAiForm?.requestSubmit();}}));
foodAiForm?.addEventListener("submit",async event=>{event.preventDefault();const question=foodAiQuestion?.value.trim();const button=foodAiForm.querySelector("button[type=submit]");if(!question||!button)return;addFoodAiMessage(question,"user");foodAiQuestion.value="";button.disabled=true;const thinking=addFoodAiMessage("FoodAI is thinking…","assistant");try{const result=await apiRequest("/ai/assist",{method:"POST",body:JSON.stringify({question,history:foodAiHistory})});thinking.textContent=result.answer+(result.disclaimer?"\n\n"+result.disclaimer:"");foodAiHistory.push({role:"user",text:question},{role:"model",text:result.answer});if(foodAiHistory.length>12)foodAiHistory.splice(0,foodAiHistory.length-12);}catch(error){thinking.textContent=error.message;}finally{button.disabled=false;foodAiQuestion?.focus();}});

async function loadMyNgoRequests(){const host=document.getElementById("ngoMyRequests");if(!host)return;if(!requireRole("ngo"))return;try{const rows=await apiRequest("/requests");host.innerHTML=rows.map(r=>`<div class="notice-item"><div><b>${safeText(r.food_name)}</b><p>${safeText(r.requested_quantity)} · ${safeText(r.status)}</p><small>${safeText(r.pickup_address)}</small></div><span class="status ${safeText(r.status)}">${safeText(r.status)}</span></div>`).join("")||"No requests yet. Explore FoodRadar to find available food.";}catch(e){host.textContent=e.message;}}
loadMyNgoRequests();
async function loadDonorRequests(){const host=document.getElementById("donorRequestRows");if(!host)return;if(!getToken()){host.innerHTML=`<tr><td colspan="5">Login as a Food Provider to manage NGO requests.</td></tr>`;return;}if(!requireRole("food_provider"))return;try{const rows=await apiRequest("/requests");host.innerHTML=rows.map(r=>`<tr><td>${safeText(r.food_name)}</td><td>${safeText(r.ngo_name)}</td><td>${safeText(r.requested_quantity)}</td><td>${safeText(r.status)}</td><td>${r.status==="pending"?`<button class="btn btn-blue small-btn" data-donor-action="accepted" data-id="${r.id}">Accept</button> <button class="btn btn-outline small-btn" data-donor-action="rejected" data-id="${r.id}">Decline</button>`:"—"}</td></tr>`).join("")||`<tr><td colspan="5">No NGO requests yet.</td></tr>`;host.querySelectorAll("[data-donor-action]").forEach(b=>b.addEventListener("click",async()=>{try{const r=await apiRequest(`/requests/${b.dataset.id}`,{method:"PATCH",body:JSON.stringify({status:b.dataset.donorAction})});showNotice(r.message);loadDonorRequests();}catch(e){showNotice(e.message);}}));}catch(e){host.innerHTML=`<tr><td colspan="5">${safeText(e.message)}</td></tr>`;}}
loadDonorRequests();

async function loadMyDonations(){const host=document.getElementById("myDonationRows");if(!host)return;if(!getToken()){host.innerHTML=`<tr><td colspan="5">Login as a Food Provider to view your donations.</td></tr>`;return;}if(!requireRole("food_provider"))return;try{const rows=await apiRequest("/donations/mine");host.innerHTML=rows.map(d=>`<tr><td>${safeText(d.food_name)}</td><td>${safeText(d.quantity)}</td><td>${safeText(d.status)}</td><td>${moneyDate(d.deadline)}</td><td>${d.status==="delivered"?`<button class="btn btn-blue small-btn" data-confirm-donation="${d.id}">Confirm impact</button>`:d.status==="completed"?`${Number(d.beneficiary_count)} people helped`:"Awaiting delivery"}</td></tr>`).join("")||`<tr><td colspan="5">No donations posted yet.</td></tr>`;host.querySelectorAll("[data-confirm-donation]").forEach(b=>b.addEventListener("click",async()=>{const raw=prompt("How many people benefited from this donation?","1");if(raw===null)return;const beneficiaryCount=Number(raw);if(!Number.isInteger(beneficiaryCount)||beneficiaryCount<1)return showNotice("Enter a whole number greater than zero.");try{const r=await apiRequest(`/donations/${b.dataset.confirmDonation}/complete`,{method:"PATCH",body:JSON.stringify({beneficiaryCount})});showNotice(r.message);loadMyDonations();}catch(e){showNotice(e.message);}}));}catch(e){host.innerHTML=`<tr><td colspan="5">${safeText(e.message)}</td></tr>`;}}
loadMyDonations();


// FoodVai Awards: live winners, permanent archive and printable digital certificates.
window.foodvaiAwardsById = {};
const awardCategoryLabel = c => ({donor:"Best Donor",ngo:"Best NGO",volunteer:"Best Volunteer"}[c]||c);
const awardPeriodLabel = a => a.award_type==="monthly"
 ? `${new Date(Number(a.period_year),Number(a.period_month)-1,1).toLocaleString("en",{month:"long"})} ${a.period_year}`
 : `${a.period_year}`;
function awardCard(a){
 window.foodvaiAwardsById[a.id]=a;
 const categoryIcons={donor:"🍱",ngo:"🤝",volunteer:"🚚"};
 const categoryIcon=categoryIcons[a.category]||"🏆";
 const photo=a.winner_photo?`<img class="award-winner-photo" src="${a.winner_photo}" alt="${safeText(a.winner_name)}">`:a.is_demo?`<div class="award-winner-placeholder demo-avatar">${a.demo_icon||"🏆"}</div>`:`<div class="award-winner-placeholder">🏆</div>`;
 const period=awardPeriodLabel(a);
 const annualClass=a.award_type==="yearly"?" annual-card":"";
 const periodType=a.award_type==="yearly"?"ANNUAL EXCELLENCE":"MONTHLY CHAMPION";
 const demoTag=a.is_demo?"<span class=\"award-demo-tag\">DEMO PREVIEW</span>":"";
 return `<article class="award-card award-winner-card${annualClass}" data-award-category="${safeText(a.category)}">
  <div class="award-card-heading"><span class="award-category-icon">${categoryIcon}</span><div class="award-label-stack">${demoTag}<span class="award-kicker">${periodType}</span></div></div>
  <div class="award-profile">${photo}</div>
  <h3>${safeText(awardCategoryLabel(a.category))}</h3>
  <p class="award-winner-name"><strong>${safeText(a.winner_name)}</strong></p>
  <p class="award-meta">${safeText(period)} <span aria-hidden="true">·</span> ${a.award_type==="yearly"?"Annual Award":"Monthly Award"}</p>
  <div class="award-card-footer"><button type="button" class="btn btn-outline award-view-certificate" data-award-certificate="${a.id}">View Certificate <span aria-hidden="true">↗</span></button></div>
 </article>`;
}
function makeDemoAward(type,category,year,month){
 const names={donor:"Ayesha Rahman",ngo:"Green Future Foundation",volunteer:"Tanvir Ahmed"};
 const icons={donor:"🍱",ngo:"🤝",volunteer:"🚚"};
 return {id:`demo-${type}-${category}`,award_type:type,category,period_year:year,period_month:month||null,winner_name:names[category],winner_photo:"",certificate_code:`DEMO-${type.toUpperCase()}-${category.toUpperCase()}`,is_demo:true,demo_icon:icons[category]};
}
function awardPendingCard(category){
 const icons={donor:"🍱",ngo:"🤝",volunteer:"🚚"};
 return `<article class="award-card award-winner-card award-pending-card" data-award-category="${category}">
  <div class="award-card-heading"><span class="award-category-icon">${icons[category]}</span><span class="award-kicker">AWAITING WINNER</span></div>
  <div class="award-profile"><div class="award-winner-placeholder">${icons[category]}</div></div>
  <h3>${awardCategoryLabel(category)}</h3>
  <p class="award-winner-name"><strong>Winner to be announced</strong></p>
  <p class="award-meta">After official verification and publication</p>
  <div class="award-card-footer"><button type="button" class="btn btn-outline award-view-certificate" disabled>View Certificate <span aria-hidden="true">↗</span></button></div>
 </article>`;
}
function openAwardCertificate(a){
 const period=awardPeriodLabel(a), category=awardCategoryLabel(a.category);
 const winPhoto=`<div class="seal">🏆</div>`;
 const w=window.open("","_blank","width=1000,height=760");
 if(!w){showNotice("Please allow pop-ups to view the certificate.");return;}
 w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>FoodVai Certificate - ${safeText(a.winner_name)}</title><style>
 *{box-sizing:border-box}body{margin:0;padding:35px;background:#f1f4fa;font-family:Georgia,serif;color:#17233b}.certificate{max-width:920px;min-height:620px;margin:auto;padding:42px;border:12px double #c79b28;background:#fff;text-align:center;position:relative}.brand{font:800 22px Arial;color:#2563eb;letter-spacing:2px}.eyebrow{margin-top:28px;color:#a17b22;letter-spacing:4px;font:700 13px Arial}.title{font-size:42px;margin:12px 0;color:#182a4b}.subtitle{font:16px Arial;color:#68758b}.seal{font-size:76px;margin:24px auto 16px}.winner{font-size:34px;color:#1e55a8;margin:8px}.detail{font:16px Arial;line-height:1.7;color:#4b5870}.code{font:12px Arial;color:#8892a4;margin-top:28px}.signature{margin:32px auto 0;border-top:1px solid #9aa5b5;width:220px;padding-top:8px;font:13px Arial;color:#526078}.actions{text-align:center;margin:20px}.actions button{padding:12px 24px;background:#2563eb;color:#fff;border:0;border-radius:8px;font-weight:bold;cursor:pointer}@media print{body{padding:0;background:#fff}.certificate{min-height:95vh;max-width:none}.actions{display:none}}</style></head><body><main class="certificate"><div class="brand">FOODVAI</div><div class="eyebrow">CERTIFICATE OF RECOGNITION</div><h1 class="title">${a.award_type==="monthly"?"Monthly Champion":"Annual Excellence Award"}</h1><p class="subtitle">This certificate is proudly presented to</p>${winPhoto}<div class="winner">${safeText(a.winner_name)}</div><p class="detail">For being recognized as <strong>${safeText(category)}</strong><br>for the period of <strong>${safeText(period)}</strong>.<br>In appreciation of verified contribution, dedication and meaningful community impact.</p>${a.is_demo?"<p style=\"font:12px Arial;color:#a17b22;margin-top:18px\">DEMO PREVIEW — SAMPLE CERTIFICATE, NOT AN OFFICIAL AWARD</p>":""}<div class="signature">FoodVai Awards Committee</div><div class="code">Certificate ID: ${safeText(a.certificate_code)}</div></main><div class="actions"><button onclick="window.print()">Print / Save as PDF</button></div></body></html>`);
 w.document.close();
}
document.addEventListener("click",e=>{const b=e.target.closest("[data-award-certificate]");if(b){const a=window.foodvaiAwardsById[b.dataset.awardCertificate];if(a)openAwardCertificate(a);}});
async function fetchAwardRows(params=""){
 const response=await fetch(`${API_BASE}/awards${params}`);const data=await response.json().catch(()=>[]);if(!response.ok)throw new Error(data.message||"Could not load awards.");return data;
}
async function loadCurrentAwards(){
 const monthly=document.getElementById("currentMonthlyAwards"),yearly=document.getElementById("currentYearlyAwards");if(!monthly&&!yearly)return;
 const now=new Date(),year=now.getFullYear(),month=now.getMonth()+1;
 try{
  const [m,y]=await Promise.all([fetchAwardRows(`?type=monthly&year=${year}&month=${month}`),fetchAwardRows(`?type=yearly&year=${year}`)]);
  const render=(rows,host,type)=>{if(!host)return;const byCat=Object.fromEntries(rows.map(a=>[a.category,a]));host.innerHTML=["donor","ngo","volunteer"].map(c=>awardCard(byCat[c]||makeDemoAward(type,c,year,type==="monthly"?month:null))).join("");};
  render(m,monthly,"monthly");render(y,yearly,"yearly");
 }catch(e){
  // Show demo winners when the live awards API is unavailable.
  const demoRows=type=>["donor","ngo","volunteer"].map(category=>makeDemoAward(type,category,year,type==="monthly"?month:null));
  if(monthly)monthly.innerHTML=demoRows("monthly").map(awardCard).join("");
  if(yearly)yearly.innerHTML=demoRows("yearly").map(awardCard).join("");
  console.warn("FoodVai Awards API unavailable; showing demo winners instead.",e);
 }
}
async function searchAwardArchive(event){
 event?.preventDefault();const host=document.getElementById("awardArchiveResults");if(!host)return;
 const type=document.getElementById("awardArchiveType")?.value||"",year=document.getElementById("awardArchiveYear")?.value||"",month=document.getElementById("awardArchiveMonth")?.value||"";
 const params=new URLSearchParams();if(type)params.set("type",type);if(year)params.set("year",year);if(month)params.set("month",month);
 host.innerHTML='<div class="empty-state">Searching award records…</div>';
 try{const rows=await fetchAwardRows(params.toString()?`?${params}`:"");if(rows.length){host.innerHTML=rows.map(awardCard).join("");}
  else {
   const now=new Date(),demoYear=Number(year)||now.getFullYear(),demoMonth=Number(month)||(now.getMonth()+1),types=type?[type]:["monthly","yearly"];
   const demos=types.flatMap(t=>["donor","ngo","volunteer"].map(c=>makeDemoAward(t,c,demoYear,t==="monthly"?demoMonth:null)));
   host.innerHTML=demos.map(awardCard).join("");
  }}
 catch(e){host.innerHTML=`<div class="empty-state">${safeText(e.message)}</div>`;}
}
loadCurrentAwards();
document.getElementById("awardArchiveForm")?.addEventListener("submit",searchAwardArchive);

// Admin publishes a verified winner and uploads the winner's consented photo.
async function initAwardAdmin(){
 const form=document.getElementById("awardPublishForm");if(!form)return;
 document.getElementById("awardYear").value=new Date().getFullYear();
 const winner=document.getElementById("awardWinner"),winnerName=document.getElementById("awardWinnerName"),category=document.getElementById("awardCategory"),type=document.getElementById("awardType"),month=document.getElementById("awardMonth"),photo=document.getElementById("awardWinnerPhoto");
 winner.addEventListener("change",()=>{const selected=winner.options[winner.selectedIndex];winnerName.value=selected?.value?(selected.textContent.split(" · ")[0]||"").trim():"";});
 const syncCategory=()=>{const role={donor:"food_provider",ngo:"ngo",volunteer:"volunteer"}[category.value];[...winner.options].forEach(o=>{if(!o.value)return;o.hidden=o.dataset.role!==role;});winner.value="";};
 category.addEventListener("change",syncCategory);type.addEventListener("change",()=>{month.disabled=type.value==="yearly";month.required=type.value==="monthly";});
 try{const candidates=await apiRequest("/admin/award-candidates");winner.innerHTML='<option value="">Select winner</option>'+candidates.map(u=>`<option value="${u.id}" data-role="${safeText(u.role)}">${safeText(u.name)} · ${safeText(u.role)}</option>`).join("");syncCategory();}
 catch(e){winner.innerHTML='<option value="">Could not load users</option>';showNotice(e.message);}
 form.addEventListener("submit",async e=>{e.preventDefault();if(!photo.files[0])return showNotice("Please upload the winner's photo.");
  const file=photo.files[0];if(!file.type.startsWith("image/"))return showNotice("Please select an image file.");
  const imageData=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>{const img=new Image();img.onload=()=>{const canvas=document.createElement("canvas"),scale=Math.min(1,900/Math.max(img.width,img.height));canvas.width=Math.round(img.width*scale);canvas.height=Math.round(img.height*scale);canvas.getContext("2d").drawImage(img,0,0,canvas.width,canvas.height);resolve(canvas.toDataURL("image/jpeg",.78));};img.onerror=reject;img.src=reader.result;};reader.onerror=reject;reader.readAsDataURL(file);});
  const payload={awardType:type.value,category:category.value,periodYear:Number(document.getElementById("awardYear").value),periodMonth:Number(month.value)||null,winnerId:Number(winner.value),winnerName:winnerName.value.trim(),winnerPhoto:imageData};
  try{const r=await apiRequest("/admin/awards",{method:"POST",body:JSON.stringify(payload)});showNotice(r.message);form.reset();month.disabled=false;}
  catch(err){showNotice(err.message);}
 });
}
initAwardAdmin();

// Donation form: fill pickup coordinates from the device.
document.getElementById("donationLocationBtn")?.addEventListener("click", () => {
    if (!navigator.geolocation) return showNotice("Location is not supported by this browser.");
    navigator.geolocation.getCurrentPosition(position => {
        donationForm.elements.latitude.value = position.coords.latitude.toFixed(7);
        donationForm.elements.longitude.value = position.coords.longitude.toFixed(7);
        showNotice("Pickup location added.");
    }, () => showNotice("Could not access location. You can enter it manually."), { enableHighAccuracy: true, timeout: 10000 });
});

function setStats(attribute, values) {
    Object.entries(values).forEach(([key, value]) => {
        const element = document.querySelector(`[${attribute}="${key}"]`);
        if (element) element.textContent = Number(value).toLocaleString();
    });
}
const sumBeneficiaries = rows => rows.reduce((total, row) => total + Number(row.beneficiary_count || 0), 0);

// NGO dashboard: live metrics and available donations.
async function loadNgoDashboard() {
    const host = document.getElementById("ngoAvailableRows");
    if (!host || currentUser()?.role !== "ngo") return;
    try {
        const [available, requests, mine] = await Promise.all([
            apiRequest("/donations"), apiRequest("/requests"), apiRequest("/donations/mine")
        ]);
        const received = mine.filter(d => d.request_status === "fulfilled");
        setStats("data-ngo-stat", {
            available: available.length,
            requests: requests.length,
            received: received.length,
            people: sumBeneficiaries(received)
        });
        host.innerHTML = available.slice(0, 10).map(d => `<tr><td>${safeText(d.foodName)}</td><td>${safeText(d.pickupAddress)}</td><td>${safeText(d.quantity)}</td><td>${moneyDate(d.deadline)}</td><td>${safeText(d.status)}</td><td><a class="btn btn-blue small-btn" href="food-details.html?id=${d.id}">View</a></td></tr>`).join("")
            || `<tr><td colspan="6">No approved donations are available right now.</td></tr>`;
    } catch (error) {
        host.innerHTML = `<tr><td colspan="6">${safeText(error.message)}</td></tr>`;
    }
}
loadNgoDashboard();

// Volunteer dashboard metrics. Refreshes after a task changes.
async function loadVolunteerStats() {
    const rows = document.getElementById("taskRows");
    if (!rows || currentUser()?.role !== "volunteer") return;
    try {
        const [tasks, rewards] = await Promise.all([apiRequest("/tasks"), apiRequest("/rewards")]);
        const own = tasks.filter(t => t.volunteer_id !== null);
        const delivered = own.filter(t => t.status === "delivered");
        setStats("data-volunteer-stat", {
            assigned: own.filter(t => !["delivered", "cancelled"].includes(t.status)).length,
            completed: delivered.length,
            people: sumBeneficiaries(delivered),
            points: rewards.points
        });
    } catch (error) {
        console.error("Volunteer stats could not be loaded:", error.message);
    }
}
loadVolunteerStats();
const taskHost = document.getElementById("taskRows");
if (taskHost) new MutationObserver(loadVolunteerStats).observe(taskHost, { childList: true });

// Admin: download the overview as a CSV file.
document.getElementById("exportReportBtn")?.addEventListener("click", async () => {
    try {
        const data = await apiRequest("/admin/overview");
        // Prefix formula characters so spreadsheets treat user text as text.
        const cell = value => `"${String(value ?? "").replace(/^[=+\-@\t\r]/, "'$&").replace(/"/g, '""')}"`;
        const lines = [
            ["Summary"], ...Object.entries(data.stats),
            [], ["Pending donations"], ["Food", "Donor", "Quantity", "Deadline"],
            ...data.pending.map(d => [d.food_name, d.donor_name, d.quantity, moneyDate(d.deadline)]),
            [], ["Recent accounts"], ["Name", "Email", "Role", "Verified"],
            ...data.users.map(u => [u.name, u.email, u.role, u.is_verified ? "Yes" : "No"])
        ];
        const link = document.createElement("a");
        link.href = URL.createObjectURL(new Blob(["\ufeff" + lines.map(row => row.map(cell).join(",")).join("\r\n")], { type: "text/csv" }));
        link.download = "foodvai-report.csv";
        link.click();
        URL.revokeObjectURL(link.href);
    } catch (error) {
        showNotice(error.message);
    }
});
