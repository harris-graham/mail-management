import {
  AccountCircle,
  Archive,
  ChevronLeft,
  Dashboard,
  Info,
  Mail,
  Menu as MenuIcon,
  MoveToInbox,
  Nature,
  RequestPage,
  SupervisedUserCircle,
} from '@mui/icons-material';
import {
  AppBar,
  Box,
  Divider,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Toolbar,
  Tooltip,
  Typography,
} from '@mui/material';
import { Link, Outlet, useNavigate, useRouterState } from '@tanstack/react-router';
import { useState } from 'react';
import { fr } from '@/i18n/fr';
import { queryClient } from '@/shared/lib/query-client';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { useCurrentUser, useLogout } from '../auth/auth';
import { ProfileDialog } from './ProfileDialog';

const DRAWER_OPEN = 240;
const DRAWER_CLOSED = 64;

const navItems = [
  { to: '/dashboard', label: fr.nav.dashboard, icon: <Dashboard /> },
  { to: '/correspondences', label: fr.nav.correspondence, icon: <Mail /> },
  { to: '/categories', label: fr.nav.category, icon: <Nature /> },
  { to: '/approved', label: fr.nav.approved, icon: <MoveToInbox /> },
  { to: '/consultations', label: fr.nav.consultation, icon: <Info /> },
  { to: '/def-requests', label: fr.nav.def, icon: <RequestPage /> },
  { to: '/archive', label: fr.nav.archive, icon: <Archive />, dividerBefore: true },
  { to: '/users', label: fr.nav.users, icon: <SupervisedUserCircle />, adminOnly: true },
] as const;

type Dialog = 'profile' | 'logout' | null;

export function AppShell() {
  const user = useCurrentUser();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const logout = useLogout();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null);
  const [dialog, setDialog] = useState<Dialog>(null);

  if (!user) return null;
  const drawerWidth = drawerOpen ? DRAWER_OPEN : DRAWER_CLOSED;

  const signOut = async () => {
    await logout.mutateAsync().catch(() => undefined);
    queryClient.clear();
    await navigate({ to: '/login' });
  };

  return (
    <Box sx={{ display: 'flex' }}>
      <AppBar position="fixed" sx={{ zIndex: (theme) => theme.zIndex.drawer + 1 }}>
        <Toolbar>
          <IconButton
            color="inherit"
            edge="start"
            aria-label={fr.nav.openMenu}
            onClick={() => setDrawerOpen(true)}
            sx={{ mr: 3, display: drawerOpen ? 'none' : 'inline-flex' }}
          >
            <MenuIcon />
          </IconButton>
          <Typography variant="h6" noWrap sx={{ flexGrow: 1 }}>
            {fr.appTitle}
          </Typography>
          <Tooltip title={fr.nav.account}>
            <IconButton
              color="inherit"
              size="large"
              aria-label={fr.nav.account}
              onClick={(e) => setMenuAnchor(e.currentTarget)}
            >
              <AccountCircle />
            </IconButton>
          </Tooltip>
          <Menu
            anchorEl={menuAnchor}
            open={Boolean(menuAnchor)}
            onClose={() => setMenuAnchor(null)}
          >
            <MenuItem
              onClick={() => {
                setMenuAnchor(null);
                setDialog('profile');
              }}
            >
              {fr.nav.profile}
            </MenuItem>
            <MenuItem
              onClick={() => {
                setMenuAnchor(null);
                setDialog('logout');
              }}
            >
              {fr.nav.logout}
            </MenuItem>
          </Menu>
        </Toolbar>
      </AppBar>

      <Drawer
        variant="permanent"
        sx={{
          width: drawerWidth,
          flexShrink: 0,
          '& .MuiDrawer-paper': {
            width: drawerWidth,
            overflowX: 'hidden',
            transition: 'width 0.2s',
          },
        }}
      >
        <Toolbar sx={{ justifyContent: 'flex-end' }}>
          <IconButton onClick={() => setDrawerOpen(false)} aria-label="Réduire le menu">
            <ChevronLeft />
          </IconButton>
        </Toolbar>
        <Divider />
        <List component="nav">
          {navItems
            .filter((item) => !('adminOnly' in item) || user.role === 'admin')
            .map((item) => (
              <Box key={item.to}>
                {'dividerBefore' in item && <Divider />}
                <Tooltip title={item.label} placement="right">
                  <ListItemButton
                    component={Link}
                    to={item.to}
                    selected={pathname.startsWith(item.to)}
                    sx={{
                      minHeight: 56,
                      px: 2.5,
                      justifyContent: drawerOpen ? 'initial' : 'center',
                    }}
                  >
                    <ListItemIcon
                      sx={{ minWidth: 0, mr: drawerOpen ? 3 : 'auto', justifyContent: 'center' }}
                    >
                      {item.icon}
                    </ListItemIcon>
                    <ListItemText primary={item.label} sx={{ opacity: drawerOpen ? 1 : 0 }} />
                  </ListItemButton>
                </Tooltip>
              </Box>
            ))}
        </List>
      </Drawer>

      <Box component="main" sx={{ flexGrow: 1, p: 3, minWidth: 0 }}>
        <Toolbar />
        <Outlet />
      </Box>

      <ProfileDialog open={dialog === 'profile'} user={user} onClose={() => setDialog(null)} />
      <ConfirmDialog
        open={dialog === 'logout'}
        title={fr.nav.logout.toUpperCase()}
        message={fr.nav.logoutConfirm}
        confirmLabel={fr.common.yes}
        confirmColor="primary"
        busy={logout.isPending}
        onConfirm={signOut}
        onClose={() => setDialog(null)}
      />
    </Box>
  );
}
