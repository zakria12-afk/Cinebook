import { createClient } from "@supabase/supabase-js";
import { PrismaClient, Role } from "@prisma/client";

const prisma = new PrismaClient();
const POSTERS_BUCKET = "posters";

const movies = [
  {
    title: "Neon Horizon",
    description:
      "In a rain-soaked megacity, a courier discovers a signal that could rewrite tomorrow. A pulse-pounding sci-fi thriller with luminous nights and human stakes.",
    posterUrl:
      "https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=800&q=80",
    durationMins: 128,
    genre: "Sci-Fi",
    rating: "PG-13",
  },
  {
    title: "The Last Reel",
    description:
      "A retired projectionist finds one final film that was never meant to be shown. A warm mystery about memory, cinema, and second chances.",
    posterUrl:
      "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=800&q=80",
    durationMins: 112,
    genre: "Drama",
    rating: "PG",
  },
  {
    title: "Midnight Express",
    description:
      "Two strangers share a night train across Europe and uncover a conspiracy racing faster than the locomotive. Stylish action with heart.",
    posterUrl:
      "https://images.unsplash.com/photo-1478720568477-152d9b164e26?w=800&q=80",
    durationMins: 119,
    genre: "Action",
    rating: "R",
  },
  {
    title: "Starlight Serenade",
    description:
      "A jazz pianist and an astrophysicist fall in love under an impossible sky. Romantic, witty, and scored like a dream.",
    posterUrl:
      "https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?w=800&q=80",
    durationMins: 105,
    genre: "Romance",
    rating: "PG-13",
  },
  {
    title: "Shadow Protocol",
    description:
      "An elite operative must choose between duty and truth when a black-ops mission goes off the map. Tense, sharp, unforgettable.",
    posterUrl:
      "https://images.unsplash.com/photo-1440404653325-ab127d49abc1?w=800&q=80",
    durationMins: 134,
    genre: "Thriller",
    rating: "R",
  },
];

function daysFromNow(days: number, hour: number) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(hour, 0, 0, 0);
  return d;
}

function adminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !key) {
    throw new Error(
      "Seed requires NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY",
    );
  }
  return createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

async function ensurePostersBucket() {
  const admin = adminClient();
  const { data: buckets } = await admin.storage.listBuckets();
  const exists = buckets?.some((b) => b.name === POSTERS_BUCKET);
  if (!exists) {
    const { error } = await admin.storage.createBucket(POSTERS_BUCKET, {
      public: true,
      fileSizeLimit: 5 * 1024 * 1024,
      allowedMimeTypes: ["image/jpeg", "image/png", "image/webp", "image/gif"],
    });
    if (error && !error.message.toLowerCase().includes("already")) {
      throw error;
    }
  }
}

async function upsertAuthUser(options: {
  email: string;
  password: string;
  name: string;
  phone: string;
  role: Role;
}) {
  const admin = adminClient();
  const list = await admin.auth.admin.listUsers({ perPage: 1000 });
  const existing = list.data.users.find(
    (u) => u.email?.toLowerCase() === options.email.toLowerCase(),
  );

  let userId: string;
  if (existing) {
    const { data, error } = await admin.auth.admin.updateUserById(existing.id, {
      password: options.password,
      email_confirm: true,
      user_metadata: { name: options.name, phone: options.phone },
      app_metadata: { role: options.role },
    });
    if (error || !data.user) throw error || new Error("update user failed");
    userId = data.user.id;
  } else {
    const { data, error } = await admin.auth.admin.createUser({
      email: options.email,
      password: options.password,
      email_confirm: true,
      user_metadata: { name: options.name, phone: options.phone },
      app_metadata: { role: options.role },
    });
    if (error || !data.user) throw error || new Error("create user failed");
    userId = data.user.id;
  }

  await prisma.user.upsert({
    where: { id: userId },
    create: {
      id: userId,
      name: options.name,
      email: options.email.toLowerCase(),
      phone: options.phone,
      role: options.role,
    },
    update: {
      name: options.name,
      email: options.email.toLowerCase(),
      phone: options.phone,
      role: options.role,
      isActive: true,
    },
  });

  return userId;
}

async function main() {
  await prisma.bookedSeat.deleteMany();
  await prisma.pendingSeat.deleteMany();
  await prisma.pendingBooking.deleteMany();
  await prisma.booking.deleteMany();
  await prisma.showtime.deleteMany();
  await prisma.movie.deleteMany();
  await prisma.user.deleteMany();

  try {
    await ensurePostersBucket();
    console.log("Ensured Storage bucket: posters");
  } catch (e) {
    console.warn("Could not ensure posters bucket:", e);
  }

  await upsertAuthUser({
    email: "admin@cinebook.local",
    password: "admin123",
    name: "Admin",
    phone: "+10000000000",
    role: Role.ADMIN,
  });

  await upsertAuthUser({
    email: "demo@cinebook.local",
    password: "user123",
    name: "Demo User",
    phone: "+15551234567",
    role: Role.USER,
  });

  for (const movie of movies) {
    const created = await prisma.movie.create({ data: movie });
    const showtimes = [
      { startsAt: daysFromNow(1, 14), hall: "Hall A", priceCents: 1200 },
      { startsAt: daysFromNow(1, 19), hall: "Hall A", priceCents: 1500 },
      { startsAt: daysFromNow(2, 20), hall: "Hall B", priceCents: 1500 },
    ];
    for (const st of showtimes) {
      await prisma.showtime.create({
        data: {
          movieId: created.id,
          startsAt: st.startsAt,
          hall: st.hall,
          rows: 8,
          cols: 10,
          priceCents: st.priceCents,
        },
      });
    }
  }

  console.log("Seeded admin@cinebook.local / admin123 (Supabase Auth + DB)");
  console.log("Seeded demo@cinebook.local / user123 (Supabase Auth + DB)");
  console.log(`Seeded ${movies.length} movies with showtimes`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
