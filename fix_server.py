import re

with open("server.ts", "r") as f:
    content = f.read()

# Add Order interface
order_interface = """interface Order {
  id: string;
  planId: string;
  planName: string;
  price: number;
  status: "pending" | "completed" | "cancelled";
  date: string;
}

interface Database {"""
content = content.replace("interface Database {", order_interface)

# Add orders array to Database interface
content = content.replace(
    "teamMembers: TeamMember[];\n}",
    "teamMembers: TeamMember[];\n  orders: Order[];\n}"
)

# Initialize orders in defaultData
content = content.replace(
    "teamMembers: [],\n};",
    "teamMembers: [],\n  orders: [\n    { id: \"o1\", planId: \"p1\", planName: \"HVM Starter\", price: 5, status: \"completed\", date: new Date().toISOString() },\n    { id: \"o2\", planId: \"p2\", planName: \"VPS Pro\", price: 15, status: \"pending\", date: new Date().toISOString() }\n  ],\n};"
)

# Add orders endpoints
endpoints = """
  // --- Orders ---
  app.get("/api/orders", (req, res) => {
    const db = readDb();
    res.json(db.orders || []);
  });

  app.post("/api/orders", (req, res) => {
    const db = readDb();
    if (!db.orders) db.orders = [];
    const newOrder: Order = {
      id: Date.now().toString(),
      planId: req.body.planId,
      planName: req.body.planName,
      price: req.body.price,
      status: req.body.status || "pending",
      date: new Date().toISOString(),
    };
    db.orders.push(newOrder);
    writeDb(db);
    res.status(201).json(newOrder);
  });

  // --- Vite Middleware / Static Serving ---"""
content = content.replace("  // --- Vite Middleware / Static Serving ---", endpoints)

with open("server.ts", "w") as f:
    f.write(content)
