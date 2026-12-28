import { AMBIENCE_TRACKS } from "./AudioManager.js";

const GALLERY_ITEMS = [
  { cat: "wolves", title: "Eurasian Gray Wolf Portrait", src: "assets/photos/wolf/Canis-lupus-lupus-portrait-01.jpg" },
  { cat: "wolves", title: "Howling Under Boreal Sky", src: "assets/photos/wolf/Canis-lupus-arctos-howling.jpg" },
  { cat: "wolves", title: "Running Wolf Through Timber", src: "assets/photos/wolf/Wolf-Running-in-the-Woods.jpg" },
  { cat: "wolves", title: "Yellowstone Delta Pack", src: "assets/photos/wolf/Yellowstone-Delta-Pack-wolf.jpg" },
  { cat: "prey", title: "Carpathian Stag", src: "assets/photos/prey/Carpathian-Stag-Cervus-elaphus.jpg" },
  { cat: "prey", title: "White-Tailed Buck", src: "assets/photos/prey/White-tailed-deer-Odocoileus-virginianus-goudotii-male-head-Chingaza.jpg" },
  { cat: "prey", title: "Mountain Hare in Frost", src: "assets/photos/prey/Mountain-hare-Lepus-timidus-Oppdal.jpg" },
  { cat: "landscape", title: "Ergaki Taiga Wilderness", src: "assets/photos/landscape/Ergaki-Taiga-in-Siberia-Dark-coniferous-forest-Sayan-Mountains-Russia.jpg" },
  { cat: "landscape", title: "Silver River Valley", src: "assets/photos/landscape/Hakatere-River-valley-Canterbury-New-Zealand.jpg" },
  { cat: "landscape", title: "Aurora Over Boreal Pine", src: "assets/photos/landscape/Aurora-borealis-glowing-over-the-boreal-forest-Chisasibi-Quebec-Canada.jpg" },
  { cat: "education", title: "Gray Wolf Range Map", src: "assets/photos/education/Present-canis-lupus-occidentalis-range.png" },
  { cat: "education", title: "Canis Lupus Cranial Study", src: "assets/photos/education/Canis-lupus-skull-side.jpg" },
];

const FILM_ITEMS = [
  {
    title: "Highland River Valley",
    thumb: "assets/video/thumbs/mixkit-aerial-view-of-lush-river-valley-and-snowy-mountains-15919.jpg",
    src: "assets/video/mixkit/aerial-view-of-lush-river-valley-and-snowy-mountains-15919.mp4",
  },
  {
    title: "Maned Wolf in Tall Grass",
    thumb: "assets/video/thumbs/mixkit-maned-wolf-in-the-high-grass-17942.jpg",
    src: "assets/video/mixkit/maned-wolf-in-the-high-grass-17942.mp4",
  },
  {
    title: "Fox Running in Snow",
    thumb: "assets/video/thumbs/mixkit-fox-running-in-the-snow-9629.jpg",
    src: "assets/video/mixkit/fox-running-in-the-snow-9629.mp4",
  },
  {
    title: "Aurora Borealis Dawn",
    thumb: "assets/video/thumbs/mixkit-aurora-borealis-at-dawn-4040.jpg",
    src: "assets/video/mixkit/aurora-borealis-at-dawn-4040.mp4",
  },
  {
    title: "Foggy Morning Ridges",
    thumb: "assets/video/thumbs/mixkit-foggy-morning-in-a-snowy-mountain-17881.jpg",
    src: "assets/video/mixkit/foggy-morning-in-a-snowy-mountain-17881.mp4",
  },
];

const FIELD_LORE = [
  {
    title: "Radial Skills: Claw, Frost, Totem, Thunder & Dash",
    body: "Use the curved bottom-right skill arc (F Claw Slash, Q Frost Bite, E Healing Totem, R Thunder Strike, Space 2-Charge Dash). Frost Bite slows charging boars, bison, and rival wolves by 50% for 4 seconds.",
  },
  {
    title: "The Wolf Den: Breeds, CP & Upgrades",
    body: "Visit the Den (Crown button) to rename your wolf, select gender, switch between Timber Gray, Frost Wolf, Crimson Dhole, Obsidian Shadow, and Silver Alpha coats on the 3D plinth, and raise Combat Power (CP) via Attributes & Skills.",
  },
  {
    title: "Co-Op Valley Hunts & 4v4 Domination",
    body: "Roam Co-Op Hunt alongside Ash & Kestrel to slay Highland Bison, Grizzly Matriarch, and Redfang Alpha, or switch to Domination Mode in the Den to capture 3 glowing Territory Beacons to 100 points.",
  },
];

export class AssetArchiveUI {
  constructor(audioManager) {
    this.audio = audioManager;
    this.drawer = document.getElementById("archive-drawer");
    this.body = document.getElementById("archive-body");
    this.lightbox = document.getElementById("media-lightbox");
    this.lightboxContent = document.getElementById("lightbox-content");
    this.activeTab = "gallery";
    this.activeCat = "all";

    this._bindEvents();
  }

  _bindEvents() {
    document.getElementById("btn-open-archive")?.addEventListener("click", () => this.open());
    document.getElementById("btn-title-guide")?.addEventListener("click", () => this.open("lore"));
    document.getElementById("btn-close-archive")?.addEventListener("click", () => this.close());
    document.getElementById("btn-close-lightbox")?.addEventListener("click", () => this.closeLightbox());

    this.drawer?.querySelectorAll("[data-archive-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        this.activeTab = btn.dataset.archiveTab;
        this.render();
      });
    });

    this.lightbox?.addEventListener("click", (e) => {
      if (e.target === this.lightbox) this.closeLightbox();
    });
  }

  open(tab = this.activeTab) {
    this.activeTab = tab;
    this.drawer?.classList.add("open");
    this.render();
  }

  close() {
    this.drawer?.classList.remove("open");
  }

  openImage(src, title) {
    if (!this.lightbox || !this.lightboxContent) return;
    this.lightboxContent.innerHTML = `<img src="${src}" alt="${title}" /><p class="lightbox-caption">${title}</p>`;
    this.lightbox.classList.remove("hidden");
  }

  openVideo(src, title) {
    if (!this.lightbox || !this.lightboxContent) return;
    this.lightboxContent.innerHTML = `<video src="${src}" controls autoplay playsinline></video><p class="lightbox-caption">${title}</p>`;
    this.lightbox.classList.remove("hidden");
  }

  closeLightbox() {
    if (!this.lightbox || !this.lightboxContent) return;
    this.lightbox.classList.add("hidden");
    this.lightboxContent.innerHTML = "";
  }

  render() {
    if (!this.body || !this.drawer) return;
    this.drawer.querySelectorAll("[data-archive-tab]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.archiveTab === this.activeTab);
    });

    if (this.activeTab === "gallery") {
      const cats = ["all", "wolves", "prey", "landscape", "education"];
      const filtered = this.activeCat === "all" ? GALLERY_ITEMS : GALLERY_ITEMS.filter((i) => i.cat === this.activeCat);
      this.body.innerHTML = `
        <div class="archive-chips">
          ${cats.map((c) => `<button class="chip-btn ${this.activeCat === c ? "active" : ""}" data-cat="${c}">${c}</button>`).join("")}
        </div>
        <div class="archive-grid">
          ${filtered
            .map(
              (item) => `
            <button class="media-card" data-img="${item.src}" data-title="${item.title}">
              <img src="${item.src}" alt="${item.title}" loading="lazy" />
              <span>${item.title}</span>
            </button>`
            )
            .join("")}
        </div>
      `;
      this.body.querySelectorAll("[data-cat]").forEach((b) => {
        b.addEventListener("click", () => {
          this.activeCat = b.dataset.cat;
          this.render();
        });
      });
      this.body.querySelectorAll("[data-img]").forEach((c) => {
        c.addEventListener("click", () => this.openImage(c.dataset.img, c.dataset.title));
      });
    } else if (this.activeTab === "films") {
      this.body.innerHTML = `
        <div class="archive-grid">
          ${FILM_ITEMS.map(
            (film) => `
            <button class="media-card" data-video="${film.src}" data-title="${film.title}">
              <img src="${film.thumb}" alt="${film.title}" loading="lazy" />
              <span>${film.title}</span>
            </button>`
          ).join("")}
        </div>
      `;
      this.body.querySelectorAll("[data-video]").forEach((c) => {
        c.addEventListener("click", () => this.openVideo(c.dataset.video, c.dataset.title));
      });
    } else if (this.activeTab === "soundscape") {
      this.body.innerHTML = `
        <div class="sound-list">
          ${AMBIENCE_TRACKS.map(
            (t) => `
            <div class="sound-row">
              <div>
                <strong>${t.label}</strong>
                <small>${t.file.split("/").pop()}</small>
              </div>
              <button class="btn-secondary small" data-track="${t.id}">Play</button>
            </div>`
          ).join("")}
          <div class="sound-row">
            <div><strong>Mute Ambience</strong><small>Silence valley background audio</small></div>
            <button class="btn-ghost small" id="btn-stop-ambience">Stop</button>
          </div>
        </div>
      `;
      this.body.querySelectorAll("[data-track]").forEach((b) => {
        b.addEventListener("click", () => this.audio.playAmbience(b.dataset.track));
      });
      document.getElementById("btn-stop-ambience")?.addEventListener("click", () => this.audio.stopAmbience());
    } else {
      this.body.innerHTML = `
        <div class="lore-list">
          ${FIELD_LORE.map(
            (item) => `
            <article class="lore-card">
              <h4>${item.title}</h4>
              <p>${item.body}</p>
            </article>`
          ).join("")}
        </div>
      `;
    }
  }
}
