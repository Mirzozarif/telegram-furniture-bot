import { useState, useMemo } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Calendar, MapPin, Tag } from "lucide-react";

export default function TrendsGallery() {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCountry, setSelectedCountry] = useState<string>("all");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedImage, setSelectedImage] = useState<number | null>(null);

  const { data: trends, isLoading } = trpc.trends.recent.useQuery();

  const filteredTrends = useMemo(() => {
    if (!trends) return [];
    return trends.filter((trend) => {
      const matchesSearch =
        (trend.trendTitle?.toLowerCase() || "").includes(searchTerm.toLowerCase()) ||
        (trend.trendDescription?.toLowerCase() || "").includes(searchTerm.toLowerCase());
      return matchesSearch;
    });
  }, [trends, searchTerm]);

  const countries = useMemo(() => {
    return ["Uzbekistan", "Tajikistan", "Kazakhstan", "Kyrgyzstan", "Turkmenistan"];
  }, []);

  const categories = useMemo(() => {
    return ["Modern", "Classic", "Neoclassical", "Minimalist", "Rustic", "Contemporary"];
  }, []);

  const selectedTrend = trends?.find((t) => t.id === selectedImage);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-8">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-white mb-2">Furniture Trends Gallery</h1>
          <p className="text-slate-400">Latest design inspiration from Uzbekistan and CIS region</p>
        </div>

        <Card className="bg-slate-800 border-slate-700 mb-8">
          <CardContent className="pt-6">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <Input
                placeholder="Search trends..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="bg-slate-700 border-slate-600 text-white placeholder-slate-400"
              />
              <Select value={selectedCountry} onValueChange={setSelectedCountry}>
                <SelectTrigger className="bg-slate-700 border-slate-600 text-white">
                  <SelectValue placeholder="Filter by country" />
                </SelectTrigger>
                <SelectContent className="bg-slate-700 border-slate-600">
                  <SelectItem value="all">All Countries</SelectItem>
                  {countries.map((country) => (
                    <SelectItem key={country} value={country}>
                      {country}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                <SelectTrigger className="bg-slate-700 border-slate-600 text-white">
                  <SelectValue placeholder="Filter by category" />
                </SelectTrigger>
                <SelectContent className="bg-slate-700 border-slate-600">
                  <SelectItem value="all">All Categories</SelectItem>
                  {categories.map((category) => (
                    <SelectItem key={category} value={category}>
                      {category}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button className="bg-blue-600 hover:bg-blue-700 text-white">Refresh Trends</Button>
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          <div className="lg:col-span-3">
            {isLoading ? (
              <div className="flex items-center justify-center h-96">
                <Loader2 className="w-8 h-8 animate-spin text-blue-400" />
              </div>
            ) : filteredTrends.length === 0 ? (
              <Card className="bg-slate-800 border-slate-700 h-96 flex items-center justify-center">
                <div className="text-center text-slate-400">
                  <p className="text-lg">No trends found</p>
                  <p className="text-sm mt-2">Try adjusting your filters</p>
                </div>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredTrends.map((trend) => (
                  <button
                    key={trend.id}
                    onClick={() => setSelectedImage(trend.id)}
                    className={`group relative overflow-hidden rounded-lg transition-all ${
                      selectedImage === trend.id
                        ? "ring-2 ring-blue-500 shadow-lg shadow-blue-500/50"
                        : "hover:shadow-lg hover:shadow-slate-700/50"
                    }`}
                  >
                    <div className="w-full h-64 bg-slate-700 flex items-center justify-center">
                      <span className="text-slate-400">Trend Image</span>
                    </div>
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
                      <div className="absolute bottom-0 left-0 right-0 p-4">
                        <h3 className="text-white font-semibold text-sm">{trend.trendTitle || "Untitled"}</h3>
                        <p className="text-slate-300 text-xs mt-1">{trend.trendDescription || "No description"}</p>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-1">
            {selectedTrend ? (
              <Card className="bg-slate-800 border-slate-700 sticky top-8">
                <CardHeader>
                  <CardTitle className="text-white text-lg">{selectedTrend.trendTitle || "Untitled"}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="w-full rounded-lg object-cover h-48 bg-slate-700 flex items-center justify-center">
                    <span className="text-slate-400">Trend Image</span>
                  </div>

                  <div>
                    <label className="text-xs text-slate-400">Description</label>
                    <p className="text-white text-sm mt-1">{selectedTrend.trendDescription || "No description"}</p>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs text-slate-400 flex items-center gap-1">
                        <MapPin className="w-3 h-3" />
                        Style
                      </label>
                      <p className="text-white text-sm mt-1">{selectedTrend.designStyle || "Unknown"}</p>
                    </div>
                    <div>
                      <label className="text-xs text-slate-400 flex items-center gap-1">
                        <Tag className="w-3 h-3" />
                        Detected
                      </label>
                      <p className="text-white text-sm mt-1">
                        {new Date(selectedTrend.detectedAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>

                  {selectedTrend.sourceUrl && (
                    <div>
                      <label className="text-xs text-slate-400">Source URL</label>
                      <p className="text-blue-400 text-sm mt-1 truncate">{selectedTrend.sourceUrl}</p>
                    </div>
                  )}

                  {selectedTrend.createdAt && (
                    <div>
                      <label className="text-xs text-slate-400 flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        Found
                      </label>
                      <p className="text-slate-300 text-sm mt-1">
                        {new Date(selectedTrend.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  )}

                  <div className="pt-4 space-y-2">
                    <Button className="w-full bg-blue-600 hover:bg-blue-700 text-white" size="sm">
                      Save to Inspiration
                    </Button>
                    <Button variant="outline" className="w-full bg-slate-700 border-slate-600 text-white hover:bg-slate-600" size="sm">
                      View Source
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <Card className="bg-slate-800 border-slate-700 sticky top-8">
                <CardContent className="pt-6">
                  <div className="text-center text-slate-400">
                    <p className="text-sm">Select an image to view details</p>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
