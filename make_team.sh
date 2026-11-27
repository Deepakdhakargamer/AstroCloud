cat src/pages/admin/AdminCategory.tsx \
  | sed 's/Category/TeamMember/g' \
  | sed 's/category/teamMember/g' \
  | sed 's/Categories/TeamMembers/g' \
  | sed 's/categories/teamMembers/g' \
  | sed 's/fetchTeamMembers/fetchTeam/g' \
  | sed 's/AdminTeamMember/AdminTeam/g' > src/pages/admin/AdminTeam.tsx
