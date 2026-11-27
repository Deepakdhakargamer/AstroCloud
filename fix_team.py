import re

with open("src/pages/admin/AdminTeam.tsx", "r") as f:
    content = f.read()

# Fix form fields
form_replacement = """                  <div className="space-y-1.5">
                    <label className="text-sm font-medium text-slate-300">Team Member Name</label>
                    <input 
                      required type="text" 
                      value={currentTeamMember.name || ""} 
                      onChange={e => setCurrentTeamMember({...currentTeamMember, name: e.target.value})}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all"
                      placeholder="e.g. John Doe"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium text-slate-300">Role / Position</label>
                    <input 
                      required type="text" 
                      value={currentTeamMember.role || ""} 
                      onChange={e => setCurrentTeamMember({...currentTeamMember, role: e.target.value})}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all"
                      placeholder="e.g. Lead Engineer"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium text-slate-300">Description</label>
                    <textarea 
                      required 
                      value={currentTeamMember.description || ""} 
                      onChange={e => setCurrentTeamMember({...currentTeamMember, description: e.target.value})}
                      rows={4}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all resize-none"
                      placeholder="e.g. Brief bio..."
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium text-slate-300">Profile Image (Optional)</label>
                    <div className="flex items-center gap-4">
                      {currentTeamMember.imageUrl && (
                        <div className="w-16 h-16 rounded-lg bg-slate-900 border border-slate-700 overflow-hidden flex-shrink-0">
                          <img src={currentTeamMember.imageUrl} alt="Preview" className="w-full h-full object-cover" />
                        </div>
                      )}
                      <div className="flex-1">
                        <input 
                          type="file" 
                          accept="image/*"
                          onChange={handleImageUpload}
                          className="w-full bg-slate-950 border border-slate-800 rounded-lg px-4 py-2.5 text-sm text-slate-400 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-indigo-600 file:text-white hover:file:bg-indigo-500 focus:outline-none transition-all"
                        />
                      </div>
                    </div>
                  </div>
"""

content = re.sub(
    r'<div className="space-y-1.5">\s*<label className="text-sm font-medium text-slate-300">TeamMember Name</label>.*?</form>',
    form_replacement + "                </form>",
    content,
    flags=re.DOTALL
)

# Fix table header
content = content.replace(
    '<th className="p-4 font-medium w-1/4">Name</th>',
    '<th className="p-4 font-medium w-1/4">Name</th>\n                  <th className="p-4 font-medium">Role</th>'
)

# Fix table body
content = content.replace(
    '<td className="p-4 font-bold text-white">{teamMember.name}</td>',
    '<td className="p-4 font-bold text-white">{teamMember.name}</td>\n                        <td className="p-4 text-slate-400 text-sm">{teamMember.role}</td>'
)

with open("src/pages/admin/AdminTeam.tsx", "w") as f:
    f.write(content)
