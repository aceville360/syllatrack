import React, { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet';
import { Bell, Check, Edit3, ClipboardCheck, GraduationCap, FileX } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import Sidebar from '@/components/Sidebar';
import Footer from '@/components/Footer';
import pb from '@/lib/pocketbaseClient';

const NotificationCenter = () => {
  const { currentUser } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('all');

  const fetchNotifications = async () => {
    setLoading(true);
    try {
      const records = await pb.collection('st_notifications').getList(1, 50, {
        filter: `recipient_id="${currentUser.id}"`,
        sort: '-created_at',
        $autoCancel: false
      });
      setNotifications(records.items);
    } catch (error) {
      console.error('Error fetching notifications:', error);
      toast.error('Failed to load notifications.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (currentUser?.id) {
      fetchNotifications();
    }
  }, [currentUser]);

  const handleMarkAsRead = async (id) => {
    try {
      await pb.collection('st_notifications').update(id, { read: true }, { $autoCancel: false });
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
    } catch (error) {
      console.error('Error marking as read:', error);
    }
  };

  const handleMarkAllAsRead = async () => {
    const unread = notifications.filter(n => !n.read);
    if (unread.length === 0) return;

    try {
      await Promise.all(unread.map(n => 
        pb.collection('st_notifications').update(n.id, { read: true }, { $autoCancel: false })
      ));
      setNotifications(prev => prev.map(n => ({ ...n, read: true })));
      toast.success('All notifications marked as read.');
    } catch (error) {
      console.error('Error marking all as read:', error);
      toast.error('Failed to update notifications.');
    }
  };

  const getIcon = (type) => {
    switch (type) {
      case 'homework_assigned': return <Edit3 className="w-5 h-5 text-blue-400" />;
      case 'test_assigned': return <ClipboardCheck className="w-5 h-5 text-amber-400" />;
      case 'exam_assigned': return <GraduationCap className="w-5 h-5 text-purple-400" />;
      default: return <Bell className="w-5 h-5 text-primary" />;
    }
  };

  const filteredNotifications = notifications.filter(n => {
    if (activeTab === 'all') return true;
    if (activeTab === 'homework') return n.type === 'homework_assigned';
    if (activeTab === 'tests') return n.type === 'test_assigned';
    if (activeTab === 'exams') return n.type === 'exam_assigned';
    return true;
  });

  return (
    <>
      <Helmet>
        <title>Notifications - SyllaTrack</title>
        <meta name="description" content="View your latest alerts and notifications" />
      </Helmet>

      <div className="flex h-screen bg-background">
        <Sidebar />
        <div className="flex-1 flex flex-col overflow-hidden">
          <main className="flex-1 overflow-y-auto">
            <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
              
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                  <h1 className="text-3xl font-bold text-foreground mb-2">Notifications</h1>
                  <p className="text-muted-foreground">Stay updated on recent assignments and curriculum changes.</p>
                </div>
                {notifications.some(n => !n.read) && (
                  <Button variant="outline" onClick={handleMarkAllAsRead} className="shrink-0">
                    <Check className="w-4 h-4 mr-2" />
                    Mark All as Read
                  </Button>
                )}
              </div>

              <Tabs defaultValue="all" value={activeTab} onValueChange={setActiveTab} className="w-full">
                <TabsList className="bg-admin-surface border border-admin-border p-1 w-full justify-start h-auto flex-wrap">
                  <TabsTrigger value="all">All</TabsTrigger>
                  <TabsTrigger value="homework">Homework</TabsTrigger>
                  <TabsTrigger value="tests">Tests</TabsTrigger>
                  <TabsTrigger value="exams">Exams</TabsTrigger>
                </TabsList>
                
                <div className="mt-6">
                  {loading ? (
                    <div className="space-y-4">
                      {[1, 2, 3].map(i => <Skeleton key={i} className="h-24 w-full bg-muted rounded-xl" />)}
                    </div>
                  ) : filteredNotifications.length === 0 ? (
                    <Card className="bg-admin-surface border-admin-border border-dashed">
                      <CardContent className="flex flex-col items-center justify-center py-16">
                        <FileX className="w-12 h-12 text-muted-foreground opacity-50 mb-4" />
                        <h3 className="text-lg font-medium text-foreground mb-1">No notifications</h3>
                        <p className="text-muted-foreground text-center max-w-sm">
                          {activeTab === 'all' 
                            ? "You're all caught up! There are no new notifications to review."
                            : `There are no new ${activeTab} notifications to review.`}
                        </p>
                      </CardContent>
                    </Card>
                  ) : (
                    <div className="space-y-4">
                      {filteredNotifications.map(notification => (
                        <Card 
                          key={notification.id} 
                          className={`border transition-all duration-200 ${
                            notification.read 
                              ? 'bg-card border-border opacity-70' 
                              : 'bg-admin-surface border-primary/30 shadow-md ring-1 ring-primary/10'
                          }`}
                        >
                          <CardContent className="p-4 sm:p-5 flex gap-4">
                            <div className="shrink-0 mt-1">
                              <div className={`p-2 rounded-full ${notification.read ? 'bg-muted' : 'bg-primary/10'}`}>
                                {getIcon(notification.type)}
                              </div>
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-4 mb-1">
                                <h4 className={`text-base font-medium truncate ${notification.read ? 'text-muted-foreground' : 'text-foreground'}`}>
                                  {notification.type.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                                </h4>
                                <span className="text-xs text-muted-foreground shrink-0">
                                  {new Date(notification.created_at).toLocaleDateString()} at {new Date(notification.created_at).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                                </span>
                              </div>
                              <p className={`text-sm ${notification.read ? 'text-muted-foreground' : 'text-foreground'}`}>
                                {notification.message}
                              </p>
                              
                              {!notification.read && (
                                <div className="mt-3 flex justify-end">
                                  <Button 
                                    size="sm" 
                                    variant="ghost" 
                                    onClick={() => handleMarkAsRead(notification.id)}
                                    className="h-8 px-3 text-xs"
                                  >
                                    <Check className="w-3 h-3 mr-1" />
                                    Mark as read
                                  </Button>
                                </div>
                              )}
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  )}
                </div>
              </Tabs>

            </div>
          </main>
          <Footer />
        </div>
      </div>
    </>
  );
};

export default NotificationCenter;