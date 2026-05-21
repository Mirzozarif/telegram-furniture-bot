import { useState, useMemo } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { MessageCircle, TrendingUp, Users, Zap } from "lucide-react";

export default function Dashboard() {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedLead, setSelectedLead] = useState<number | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const { data: allLeads, isLoading: leadsLoading } = trpc.leads.list.useQuery();
  const { data: conversationHistory } = selectedLead
    ? trpc.conversations.getHistory.useQuery({ leadId: selectedLead })
    : { data: undefined };

  const filteredLeads = useMemo(() => {
    if (!allLeads) return [];
    return allLeads.filter((lead) => {
      const matchesSearch =
        (lead.firstName?.toLowerCase() || "").includes(searchTerm.toLowerCase()) ||
        (lead.lastName?.toLowerCase() || "").includes(searchTerm.toLowerCase()) ||
        (lead.telegramUsername?.toLowerCase() || "").includes(searchTerm.toLowerCase());
      const matchesStatus = statusFilter === "all" || lead.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [allLeads, searchTerm, statusFilter]);

  const selectedLeadData = allLeads?.find((l) => l.id === selectedLead);

  const stats = useMemo(() => {
    if (!allLeads) return { total: 0, new: 0, inProgress: 0, converted: 0 };
    return {
      total: allLeads.length,
      new: allLeads.filter((l) => l.status === "new").length,
      inProgress: allLeads.filter((l) => l.status === "in_progress").length,
      converted: allLeads.filter((l) => l.status === "converted").length,
    };
  }, [allLeads]);

  const getStatusBadge = (status: string | null) => {
    switch (status) {
      case "new":
        return <Badge className="bg-blue-500">New</Badge>;
      case "in_progress":
        return <Badge className="bg-yellow-500">In Progress</Badge>;
      case "converted":
        return <Badge className="bg-green-500">Converted</Badge>;
      default:
        return <Badge>Unknown</Badge>;
    }
  };

  const getQualificationColor = (score: number | null) => {
    const s = score || 0;
    if (s >= 75) return "text-green-600";
    if (s >= 50) return "text-yellow-600";
    return "text-red-600";
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-8">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-white mb-2">Lead Dashboard</h1>
          <p className="text-slate-400">Manage and track your furniture sales leads</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <Card className="bg-slate-800 border-slate-700">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-slate-400 flex items-center gap-2">
                <Users className="w-4 h-4" />
                Total Leads
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-white">{stats.total}</div>
            </CardContent>
          </Card>

          <Card className="bg-slate-800 border-slate-700">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-slate-400 flex items-center gap-2">
                <Zap className="w-4 h-4" />
                New Leads
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-blue-400">{stats.new}</div>
            </CardContent>
          </Card>

          <Card className="bg-slate-800 border-slate-700">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-slate-400 flex items-center gap-2">
                <MessageCircle className="w-4 h-4" />
                In Progress
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-yellow-400">{stats.inProgress}</div>
            </CardContent>
          </Card>

          <Card className="bg-slate-800 border-slate-700">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-slate-400 flex items-center gap-2">
                <TrendingUp className="w-4 h-4" />
                Converted
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-green-400">{stats.converted}</div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1">
            <Card className="bg-slate-800 border-slate-700 h-full">
              <CardHeader>
                <CardTitle className="text-white">Leads</CardTitle>
                <CardDescription className="text-slate-400">
                  {filteredLeads.length} leads found
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  <Input
                    placeholder="Search leads..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="bg-slate-700 border-slate-600 text-white placeholder-slate-400"
                  />
                  <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger className="bg-slate-700 border-slate-600 text-white">
                      <SelectValue placeholder="Filter by status" />
                    </SelectTrigger>
                    <SelectContent className="bg-slate-700 border-slate-600">
                      <SelectItem value="all">All Statuses</SelectItem>
                      <SelectItem value="new">New</SelectItem>
                      <SelectItem value="in_progress">In Progress</SelectItem>
                      <SelectItem value="converted">Converted</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {leadsLoading ? (
                    <div className="text-slate-400 text-center py-4">Loading...</div>
                  ) : filteredLeads.length === 0 ? (
                    <div className="text-slate-400 text-center py-4">No leads found</div>
                  ) : (
                    filteredLeads.map((lead) => (
                      <button
                        key={lead.id}
                        onClick={() => setSelectedLead(lead.id)}
                        className={`w-full text-left p-3 rounded-lg transition-all ${
                          selectedLead === lead.id
                            ? "bg-slate-600 border border-slate-500"
                            : "bg-slate-700 hover:bg-slate-600 border border-slate-700"
                        }`}
                      >
                        <div className="flex justify-between items-start mb-2">
                          <div className="font-medium text-white">
                            {lead.firstName} {lead.lastName}
                          </div>
                          {getStatusBadge(lead.status)}
                        </div>
                        <div className="text-xs text-slate-400 mb-2">
                          @{lead.telegramUsername || "unknown"}
                        </div>
                        <div className={`text-sm font-semibold ${getQualificationColor(lead.qualificationScore || 0)}`}>
                          Score: {lead.qualificationScore || 0}/100
                        </div>
                      </button>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="lg:col-span-2">
            {selectedLeadData ? (
              <Tabs defaultValue="details" className="space-y-4">
                <TabsList className="bg-slate-700 border-slate-600">
                  <TabsTrigger value="details">Details</TabsTrigger>
                  <TabsTrigger value="conversation">Conversation</TabsTrigger>
                </TabsList>

                <TabsContent value="details">
                  <Card className="bg-slate-800 border-slate-700">
                    <CardHeader>
                      <CardTitle className="text-white">
                        {selectedLeadData.firstName} {selectedLeadData.lastName}
                      </CardTitle>
                      <CardDescription className="text-slate-400">
                        Lead ID: {selectedLeadData.id}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="text-sm text-slate-400">Status</label>
                          <div className="mt-1">{getStatusBadge(selectedLeadData.status)}</div>
                        </div>
                        <div>
                          <label className="text-sm text-slate-400">Qualification Score</label>
                          <div className={`mt-1 text-2xl font-bold ${getQualificationColor(selectedLeadData.qualificationScore || 0)}`}>
                            {selectedLeadData.qualificationScore || 0}/100
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="text-sm text-slate-400">Telegram Username</label>
                          <p className="text-white mt-1">@{selectedLeadData.telegramUsername || "N/A"}</p>
                        </div>
                        <div>
                          <label className="text-sm text-slate-400">Phone</label>
                          <p className="text-white mt-1">{selectedLeadData.phoneNumber || "Not provided"}</p>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="text-sm text-slate-400">Bedroom Style</label>
                          <p className="text-white mt-1 capitalize">{selectedLeadData.bedrooomStyle || "Not specified"}</p>
                        </div>
                        <div>
                          <label className="text-sm text-slate-400">Budget</label>
                          <p className="text-white mt-1">
                            {selectedLeadData.budgetMin && selectedLeadData.budgetMax
                              ? `${selectedLeadData.budgetMin} - ${selectedLeadData.budgetMax} ${selectedLeadData.budgetCurrency}`
                              : "Not specified"}
                          </p>
                        </div>
                      </div>

                      <div>
                        <label className="text-sm text-slate-400">Notes</label>
                        <p className="text-white mt-1">{selectedLeadData.notes || "No notes"}</p>
                      </div>

                      <div className="grid grid-cols-2 gap-2 pt-4">
                        <Button variant="outline" className="bg-slate-700 border-slate-600 text-white hover:bg-slate-600">
                          Edit Lead
                        </Button>
                        <Button className="bg-blue-600 hover:bg-blue-700 text-white">
                          Send Message
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>

                <TabsContent value="conversation">
                  <Card className="bg-slate-800 border-slate-700">
                    <CardHeader>
                      <CardTitle className="text-white">Conversation History</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4 max-h-96 overflow-y-auto">
                        {!conversationHistory || conversationHistory.length === 0 ? (
                          <div className="text-slate-400 text-center py-8">No messages yet</div>
                        ) : (
                          conversationHistory.map((msg) => (
                            <div
                              key={msg.id}
                              className={`p-3 rounded-lg ${
                                msg.senderType === "bot"
                                  ? "bg-slate-700 text-slate-100"
                                  : "bg-blue-600 text-white ml-auto max-w-xs"
                              }`}
                            >
                              <p className="text-sm">{msg.message}</p>
                              <p className="text-xs mt-1 opacity-70">
                                {new Date(msg.createdAt).toLocaleTimeString()}
                              </p>
                            </div>
                          ))
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>
              </Tabs>
            ) : (
              <Card className="bg-slate-800 border-slate-700 h-96 flex items-center justify-center">
                <div className="text-center text-slate-400">
                  <p className="text-lg">Select a lead to view details</p>
                </div>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
