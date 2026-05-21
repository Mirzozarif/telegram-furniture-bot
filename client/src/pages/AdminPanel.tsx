import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Plus, Trash2, Edit2, Save } from "lucide-react";

export default function AdminPanel() {
  const [activeTab, setActiveTab] = useState("bot-config");
  const [editingConfig, setEditingConfig] = useState<{ key: string; value: string } | null>(null);
  const [newChannel, setNewChannel] = useState({ username: "", name: "", url: "", country: "", category: "" });

  const { data: botConfigs, refetch: refetchConfigs } = trpc.botConfig.getAll.useQuery();
  const { mutate: updateConfig } = trpc.botConfig.set.useMutation({
    onSuccess: () => {
      refetchConfigs();
      toast.success("Configuration updated");
      setEditingConfig(null);
    },
  });

  const { data: channels, refetch: refetchChannels } = trpc.monitoredChannels.list.useQuery();
  const { mutate: addChannel } = trpc.monitoredChannels.add.useMutation({
    onSuccess: () => {
      refetchChannels();
      toast.success("Channel added");
      setNewChannel({ username: "", name: "", url: "", country: "", category: "" });
    },
  });

  const handleSaveConfig = () => {
    if (editingConfig) {
      updateConfig({
        key: editingConfig.key,
        value: editingConfig.value,
      });
    }
  };

  const handleAddChannel = () => {
    if (!newChannel.username || !newChannel.name) {
      toast.error("Please fill in channel username and name");
      return;
    }
    addChannel({
      channelUsername: newChannel.username,
      channelName: newChannel.name,
      channelUrl: newChannel.url || undefined,
      country: newChannel.country || undefined,
      category: newChannel.category || undefined,
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-8">
      <div className="max-w-6xl mx-auto">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-white mb-2">Admin Panel</h1>
          <p className="text-slate-400">Configure your bot and manage monitored channels</p>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="bg-slate-700 border-slate-600">
            <TabsTrigger value="bot-config">Bot Configuration</TabsTrigger>
            <TabsTrigger value="channels">Monitored Channels</TabsTrigger>
            <TabsTrigger value="responses">Bot Responses</TabsTrigger>
          </TabsList>

          <TabsContent value="bot-config" className="space-y-4">
            <Card className="bg-slate-800 border-slate-700">
              <CardHeader>
                <CardTitle className="text-white">Bot Settings</CardTitle>
                <CardDescription className="text-slate-400">
                  Customize your bots behavior and responses
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div>
                  <label className="text-sm font-medium text-slate-300">System Prompt</label>
                  <p className="text-xs text-slate-400 mb-2">Instructions for how the bot should behave</p>
                  {editingConfig?.key === "system_prompt" ? (
                    <div className="space-y-2">
                      <Textarea
                        value={editingConfig.value}
                        onChange={(e) => setEditingConfig({ ...editingConfig, value: e.target.value })}
                        className="bg-slate-700 border-slate-600 text-white h-32"
                      />
                      <div className="flex gap-2">
                        <Button
                          onClick={handleSaveConfig}
                          className="bg-green-600 hover:bg-green-700 text-white"
                          size="sm"
                        >
                          <Save className="w-4 h-4 mr-2" />
                          Save
                        </Button>
                        <Button
                          onClick={() => setEditingConfig(null)}
                          variant="outline"
                          className="bg-slate-700 border-slate-600 text-white hover:bg-slate-600"
                          size="sm"
                        >
                          Cancel
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="bg-slate-700 p-3 rounded-lg text-slate-200 text-sm mb-2 max-h-32 overflow-y-auto">
                      {botConfigs?.find((c) => c.configKey === "system_prompt")?.configValue ||
                        "No system prompt set"}
                    </div>
                  )}
                  {editingConfig?.key !== "system_prompt" && (
                    <Button
                      onClick={() =>
                        setEditingConfig({
                          key: "system_prompt",
                          value: botConfigs?.find((c) => c.configKey === "system_prompt")?.configValue || "",
                        })
                      }
                      variant="outline"
                      className="bg-slate-700 border-slate-600 text-white hover:bg-slate-600"
                      size="sm"
                    >
                      <Edit2 className="w-4 h-4 mr-2" />
                      Edit
                    </Button>
                  )}
                </div>

                <div>
                  <label className="text-sm font-medium text-slate-300">Service Description</label>
                  <p className="text-xs text-slate-400 mb-2">Tell clients about your furniture services</p>
                  {editingConfig?.key === "service_description" ? (
                    <div className="space-y-2">
                      <Textarea
                        value={editingConfig.value}
                        onChange={(e) => setEditingConfig({ ...editingConfig, value: e.target.value })}
                        className="bg-slate-700 border-slate-600 text-white h-32"
                      />
                      <div className="flex gap-2">
                        <Button
                          onClick={handleSaveConfig}
                          className="bg-green-600 hover:bg-green-700 text-white"
                          size="sm"
                        >
                          <Save className="w-4 h-4 mr-2" />
                          Save
                        </Button>
                        <Button
                          onClick={() => setEditingConfig(null)}
                          variant="outline"
                          className="bg-slate-700 border-slate-600 text-white hover:bg-slate-600"
                          size="sm"
                        >
                          Cancel
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="bg-slate-700 p-3 rounded-lg text-slate-200 text-sm mb-2 max-h-32 overflow-y-auto">
                      {botConfigs?.find((c) => c.configKey === "service_description")?.configValue ||
                        "No service description set"}
                    </div>
                  )}
                  {editingConfig?.key !== "service_description" && (
                    <Button
                      onClick={() =>
                        setEditingConfig({
                          key: "service_description",
                          value: botConfigs?.find((c) => c.configKey === "service_description")?.configValue || "",
                        })
                      }
                      variant="outline"
                      className="bg-slate-700 border-slate-600 text-white hover:bg-slate-600"
                      size="sm"
                    >
                      <Edit2 className="w-4 h-4 mr-2" />
                      Edit
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="channels" className="space-y-4">
            <Card className="bg-slate-800 border-slate-700">
              <CardHeader>
                <CardTitle className="text-white">Add New Channel</CardTitle>
                <CardDescription className="text-slate-400">
                  Add Telegram channels to monitor for furniture trends
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Input
                    placeholder="Channel Username (e.g., @furniture_design)"
                    value={newChannel.username}
                    onChange={(e) => setNewChannel({ ...newChannel, username: e.target.value })}
                    className="bg-slate-700 border-slate-600 text-white placeholder-slate-400"
                  />
                  <Input
                    placeholder="Channel Name"
                    value={newChannel.name}
                    onChange={(e) => setNewChannel({ ...newChannel, name: e.target.value })}
                    className="bg-slate-700 border-slate-600 text-white placeholder-slate-400"
                  />
                  <Input
                    placeholder="Channel URL (optional)"
                    value={newChannel.url}
                    onChange={(e) => setNewChannel({ ...newChannel, url: e.target.value })}
                    className="bg-slate-700 border-slate-600 text-white placeholder-slate-400"
                  />
                  <Input
                    placeholder="Country (e.g., Uzbekistan)"
                    value={newChannel.country}
                    onChange={(e) => setNewChannel({ ...newChannel, country: e.target.value })}
                    className="bg-slate-700 border-slate-600 text-white placeholder-slate-400"
                  />
                  <Input
                    placeholder="Category (e.g., furniture, design)"
                    value={newChannel.category}
                    onChange={(e) => setNewChannel({ ...newChannel, category: e.target.value })}
                    className="bg-slate-700 border-slate-600 text-white placeholder-slate-400"
                  />
                  <Button
                    onClick={handleAddChannel}
                    className="bg-blue-600 hover:bg-blue-700 text-white"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Add Channel
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-slate-800 border-slate-700">
              <CardHeader>
                <CardTitle className="text-white">Active Channels</CardTitle>
                <CardDescription className="text-slate-400">
                  {channels?.length || 0} channels being monitored
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {!channels || channels.length === 0 ? (
                    <div className="text-slate-400 text-center py-8">No channels added yet</div>
                  ) : (
                    channels.map((channel) => (
                      <div key={channel.id} className="bg-slate-700 p-4 rounded-lg flex justify-between items-start">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <h3 className="text-white font-medium">{channel.channelName}</h3>
                            <Badge className="bg-green-600">Active</Badge>
                          </div>
                          <p className="text-sm text-slate-400">@{channel.channelUsername}</p>
                          {channel.country && (
                            <p className="text-xs text-slate-500 mt-1">Location: {channel.country}</p>
                          )}
                          {channel.category && (
                            <p className="text-xs text-slate-500">Category: {channel.category}</p>
                          )}
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-red-400 hover:text-red-300 hover:bg-red-900/20"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="responses">
            <Card className="bg-slate-800 border-slate-700">
              <CardHeader>
                <CardTitle className="text-white">Response Templates</CardTitle>
                <CardDescription className="text-slate-400">
                  Customize bot responses for common scenarios
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-slate-400 text-center py-12">
                  <p>Response templates coming soon</p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
