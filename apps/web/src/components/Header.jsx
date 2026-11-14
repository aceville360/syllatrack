import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { LogOut, Settings, Building, ChevronDown, LayoutDashboard, UserRound } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import pb from '@/lib/pocketbaseClient.js';

const Header = () => {
  const { currentSchool, currentUser, userSchools, setCurrentSchool, logout } = useAuth();
  const location = useLocation();

  if (!currentUser) return null;

  return (
    <header className="sticky top-0 z-30 w-full border-b border-border bg-card">
      {/* Optional decorative top border using school primary color */}
      <div className="h-1 w-full bg-school-primary" />
      
      <div className="flex h-16 items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-6">
          <Link to="/dashboard" className="flex items-center gap-3 group">
            {currentSchool?.logo ? (
              <img src={pb.files.getUrl(currentSchool, currentSchool.logo)} alt={currentSchool.name} className="h-9 w-auto rounded object-contain" />
            ) : (
              <div className="w-9 h-9 rounded bg-school-primary flex items-center justify-center text-primary-foreground font-bold text-lg shadow-sm group-hover:opacity-90 transition-opacity">
                {currentSchool?.name?.charAt(0) || 'S'}
              </div>
            )}
            <div className="hidden md:flex flex-col">
              <span className="font-bold text-foreground text-sm leading-tight group-hover:text-school-primary transition-colors">{currentSchool?.name || 'SyllaTrack'}</span>
              <span className="text-xs text-muted-foreground leading-tight">Curriculum Hub</span>
            </div>
          </Link>
        </div>

        <div className="flex items-center gap-3">
          
          <nav className="hidden md:flex items-center gap-1 mr-4">
            {['director', 'hod'].includes(currentUser?.role) && (
              <Button variant="ghost" size="sm" asChild className={location.pathname === '/dashboard' ? 'bg-muted' : ''}>
                <Link to="/dashboard"><LayoutDashboard className="w-4 h-4 mr-2" /> Dashboard</Link>
              </Button>
            )}
            {currentUser?.role === 'director' && (
              <Button variant="ghost" size="sm" asChild className={location.pathname === '/school-admin' ? 'bg-muted' : ''}>
                <Link to="/school-admin"><Settings className="w-4 h-4 mr-2" /> Settings</Link>
              </Button>
            )}
          </nav>

          {userSchools.length > 1 && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="hidden sm:flex border-border bg-background">
                  <Building className="w-4 h-4 mr-2 text-school-primary" />
                  <span className="truncate max-w-[120px]">{currentSchool?.name}</span>
                  <ChevronDown className="w-3 h-3 ml-2 opacity-50" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56 bg-popover border-border">
                <DropdownMenuLabel>Switch School</DropdownMenuLabel>
                <DropdownMenuSeparator className="bg-border" />
                {userSchools.map(school => (
                  <DropdownMenuItem 
                    key={school.id} 
                    onClick={() => setCurrentSchool(school.id)}
                    className={`cursor-pointer ${currentSchool?.id === school.id ? 'bg-muted' : ''}`}
                  >
                    {school.name}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          )}

          <div className="flex items-center gap-2 pl-4 border-l border-border">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="relative h-9 w-9 rounded-full">
                  <div className="h-9 w-9 rounded-full bg-muted flex items-center justify-center border border-border">
                    <span className="font-medium text-sm text-foreground">{currentUser.name.charAt(0)}</span>
                  </div>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="bg-popover border-border w-56">
                <div className="flex flex-col space-y-1 p-2">
                  <p className="text-sm font-medium leading-none text-foreground">{currentUser.name}</p>
                  <p className="text-xs leading-none text-muted-foreground">{currentUser.email}</p>
                  <div className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold w-fit mt-2 bg-primary/10 text-primary border-primary/20 capitalize">
                    {currentUser.role}
                  </div>
                </div>
                <DropdownMenuSeparator className="bg-border" />
                <DropdownMenuItem asChild className="cursor-pointer">
                  <Link to="/account">
                    <UserRound className="mr-2 h-4 w-4" />
                    <span>Account settings</span>
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={logout} className="text-destructive focus:bg-destructive/10 focus:text-destructive cursor-pointer">
                  <LogOut className="mr-2 h-4 w-4" />
                  <span>Log out</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;