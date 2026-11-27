with open("src/api.ts", "r") as f:
    content = f.read()

content = content.replace("TeamMember, Order", "TeamMember")
content = content.replace('import { Category, Plan, TeamMember } from "./types";', 'import { Category, Plan, TeamMember, Order } from "./types";')

with open("src/api.ts", "w") as f:
    f.write(content)
