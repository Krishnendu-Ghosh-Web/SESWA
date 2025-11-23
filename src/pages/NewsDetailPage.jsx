import React, { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import {
  Calendar,
  Clock,
  User,
  Tag,
  ArrowLeft,
  Share2,
  BookOpen,
  Eye,
  Heart,
  MessageCircle,
  Facebook,
  Twitter,
  Linkedin,
  Copy,
  CheckCircle,
} from "lucide-react";

const NewsDetailPage = () => {
  const { id } = useParams();
  const [article, setArticle] = useState(null);
  const [relatedNews, setRelatedNews] = useState([]);
  const [isLiked, setIsLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const [showShareMenu, setShowShareMenu] = useState(false);
  const [copySuccess, setCopySuccess] = useState(false);

  // Mock article data
  const mockArticle = {
    id: 1,
    title: "SESWA Annual Picnic 2025 – Registration Open 🎉",
    content: `
    <article class="prose lg:prose-lg max-w-none">
      <!-- Intro -->
      <section class="mb-6">
        <p class="text-lg leading-relaxed">
          <strong>Santal Engineering Students' Welfare Association (SESWA)</strong> proudly invites you to join our 
          <em>Annual Picnic 2025</em>, happening on 
          <strong>January 26, 2025 (Republic Day)</strong> at the scenic 
          <strong>Eco Park, New Town, Kolkata</strong>.
        </p>
        <p class="mt-2 text-gray-600">
          This year’s picnic is set to be the <strong>biggest celebration</strong> yet – 
          bringing together <strong>200+ participants</strong> from 14 partner colleges, including students, alumni, and faculty members.
        </p>
      </section>

      <!-- Event Details -->
      <section class="mb-8">
        <h2 class="text-2xl font-bold border-b pb-2 mb-3">📍 Event Details</h2>
        <ul class="space-y-2 text-gray-700">
          <li><strong>Date:</strong> January 26, 2025 (Republic Day)</li>
          <li><strong>Time:</strong> 10:00 AM – 6:00 PM</li>
          <li><strong>Venue:</strong> Eco Park, New Town, Kolkata</li>
          <li><strong>Registration Fee:</strong> ₹300 per person 
            <br><span class="text-green-600 font-medium">Early Bird: ₹250 (till Dec 15, 2024)</span>
          </li>
        </ul>
      </section>

      <!-- Activities -->
      <section class="mb-8">
        <h2 class="text-2xl font-bold border-b pb-2 mb-3">🎊 Activities & Highlights</h2>
        <p class="mb-2">Here’s what you can look forward to:</p>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <ul class="list-disc list-inside space-y-1">
            <li>Cultural performances showcasing <strong>Santal traditions</strong></li>
            <li>Technical quiz competition with exciting prizes</li>
            <li>Sports events – Cricket, Football, Badminton</li>
            <li>Alumni networking session</li>
          </ul>
          <ul class="list-disc list-inside space-y-1">
            <li>Traditional <strong>Santal lunch</strong></li>
            <li>Photography contest</li>
            <li>Live music & dance performances</li>
            <li>Fun games & entertainment</li>
          </ul>
        </div>
      </section>

      <!-- Registration -->
      <section class="mb-8">
        <h2 class="text-2xl font-bold border-b pb-2 mb-3">📝 Registration</h2>
        <p>
          Registration is open until <strong>January 20, 2025</strong>, or until we reach full capacity. 
          <span class="text-blue-600 font-medium">Register early to secure your spot!</span>
        </p>
        <ol class="list-decimal list-inside mt-3 space-y-1">
          <li>Visit our online registration portal</li>
          <li>Fill in your personal and college details</li>
          <li>Make the secure online payment</li>
          <li>Receive confirmation with event details</li>
        </ol>
      </section>

      <!-- Transport -->
      <section class="mb-8">
        <h2 class="text-2xl font-bold border-b pb-2 mb-3">🚌 Transportation</h2>
        <p>
          SESWA will provide <strong>special buses</strong> from major colleges and nearby railway stations. 
          Exact routes and timings will be shared with registered participants closer to the event.
        </p>
      </section>

      <!-- Contact -->
      <section class="mb-8">
        <h2 class="text-2xl font-bold border-b pb-2 mb-3">📞 Contact Information</h2>
        <ul class="text-gray-700 space-y-1">
          <li><strong>Email:</strong> events@seswa.org</li>
          <li><strong>Phone:</strong> +91-XXXXXXXXXX</li>
          <li><strong>WhatsApp Group:</strong> Invitation link will be shared after registration</li>
        </ul>
      </section>

      <!-- CTA -->
      <section class="mt-10 text-center">
        <p class="text-lg font-medium mb-4">
          ✨ Don’t miss this chance to celebrate our culture and make unforgettable memories.  
        </p>
        <a href="#register" 
           class="inline-block bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-xl shadow-md font-semibold transition">
          👉 Register Now
        </a>
      </section>
    </article>
  `,
    category: "events",
    type: "announcement",
    priority: "high",
    author: "SESWA Events Committee",
    publishedAt: "2024-12-01T10:00:00Z",
    updatedAt: "2024-12-01T10:00:00Z",
    image: null,
    tags: [
      "annual picnic",
      "registration",
      "community event",
      "eco park",
      "cultural",
    ],
    views: 1250,
    likes: 89,
    comments: 23,
  };

  const mockRelatedNews = [
    {
      id: 2,
      title: "Freshers Welcome 2024 - Huge Success!",
      excerpt: "Over 150 new students attended our Freshers Welcome event.",
      publishedAt: "2024-10-20T18:30:00Z",
      category: "events",
    },
    {
      id: 3,
      title: "WBJEE 2025 Counselling Guidance Sessions",
      excerpt: "Free WBJEE counselling sessions for Santal students.",
      publishedAt: "2024-11-20T16:45:00Z",
      category: "academic",
    },
    {
      id: 4,
      title: "New Partnership with Tech Mahindra",
      excerpt: "SESWA signs MoU for exclusive internship opportunities.",
      publishedAt: "2024-11-18T11:20:00Z",
      category: "partnerships",
    },
  ];

  useEffect(() => {
    // In a real app, fetch article by ID
    setArticle(mockArticle);
    setRelatedNews(mockRelatedNews);
    setLikeCount(mockArticle.likes);
  }, [id]);

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const handleLike = () => {
    setIsLiked(!isLiked);
    setLikeCount((prev) => (isLiked ? prev - 1 : prev + 1));
  };

  const handleShare = (platform) => {
    const url = window.location.href;
    const title = article?.title || "";

    switch (platform) {
      case "facebook":
        window.open(
          `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
            url
          )}`,
          "_blank"
        );
        break;
      case "twitter":
        window.open(
          `https://twitter.com/intent/tweet?url=${encodeURIComponent(
            url
          )}&text=${encodeURIComponent(title)}`,
          "_blank"
        );
        break;
      case "linkedin":
        window.open(
          `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(
            url
          )}`,
          "_blank"
        );
        break;
      case "copy":
        navigator.clipboard.writeText(url);
        setCopySuccess(true);
        setTimeout(() => setCopySuccess(false), 2000);
        break;
    }
    setShowShareMenu(false);
  };

  if (!article) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading article...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Back Button */}
        <Link
          to="/news"
          className="inline-flex items-center text-primary-600 hover:text-primary-700 mb-8 font-medium"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to News
        </Link>

        {/* Article */}
        <article className="bg-white rounded-lg shadow-md overflow-hidden">
          {/* Header */}
          <div className="px-8 py-6 border-b border-gray-200">
            <div className="flex items-center mb-4">
              <span className="px-3 py-1 bg-primary-100 text-primary-800 text-sm font-medium rounded-full uppercase tracking-wide">
                {article.type}
              </span>
              <span className="ml-3 px-3 py-1 bg-gray-100 text-gray-700 text-sm font-medium rounded-full">
                {article.category}
              </span>
            </div>

            <h1 className="text-3xl md:text-4xl font-heading font-bold text-gray-900 mb-4">
              {article.title}
            </h1>

            <div className="flex items-center justify-between">
              <div className="flex items-center text-sm text-gray-600 space-x-4">
                <div className="flex items-center">
                  <User className="h-4 w-4 mr-1" />
                  <span>{article.author}</span>
                </div>
                <div className="flex items-center">
                  <Calendar className="h-4 w-4 mr-1" />
                  <span>{formatDate(article.publishedAt)}</span>
                </div>
                <div className="flex items-center">
                  <Eye className="h-4 w-4 mr-1" />
                  <span>{article.views} views</span>
                </div>
              </div>

              <div className="flex items-center space-x-4">
                <button
                  onClick={handleLike}
                  className={`flex items-center space-x-1 px-3 py-1 rounded-lg transition-colors duration-200 ${
                    isLiked
                      ? "bg-red-100 text-red-600"
                      : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                  }`}
                >
                  <Heart
                    className={`h-4 w-4 ${isLiked ? "fill-current" : ""}`}
                  />
                  <span>{likeCount}</span>
                </button>

                <div className="relative">
                  <button
                    onClick={() => setShowShareMenu(!showShareMenu)}
                    className="flex items-center space-x-1 px-3 py-1 bg-gray-100 text-gray-600 hover:bg-gray-200 rounded-lg transition-colors duration-200"
                  >
                    <Share2 className="h-4 w-4" />
                    <span>Share</span>
                  </button>

                  {showShareMenu && (
                    <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 z-10">
                      <div className="py-2">
                        <button
                          onClick={() => handleShare("facebook")}
                          className="flex items-center w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                        >
                          <Facebook className="h-4 w-4 mr-3 text-blue-600" />
                          Share on Facebook
                        </button>
                        <button
                          onClick={() => handleShare("twitter")}
                          className="flex items-center w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                        >
                          <Twitter className="h-4 w-4 mr-3 text-blue-400" />
                          Share on Twitter
                        </button>
                        <button
                          onClick={() => handleShare("linkedin")}
                          className="flex items-center w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                        >
                          <Linkedin className="h-4 w-4 mr-3 text-blue-700" />
                          Share on LinkedIn
                        </button>
                        <button
                          onClick={() => handleShare("copy")}
                          className="flex items-center w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                        >
                          {copySuccess ? (
                            <CheckCircle className="h-4 w-4 mr-3 text-green-600" />
                          ) : (
                            <Copy className="h-4 w-4 mr-3" />
                          )}
                          {copySuccess ? "Copied!" : "Copy Link"}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Content */}
          <div className="px-8 py-6">
            <div
              className="prose prose-lg max-w-none"
              dangerouslySetInnerHTML={{ __html: article.content }}
            />
          </div>

          {/* Tags */}
          <div className="px-8 py-4 border-t border-gray-200">
            <div className="flex items-center">
              <Tag className="h-4 w-4 text-gray-400 mr-2" />
              <div className="flex flex-wrap gap-2">
                {article.tags.map((tag, index) => (
                  <span
                    key={index}
                    className="px-2 py-1 bg-gray-100 text-gray-600 text-sm rounded-full"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </article>

        {/* Related News */}
        {relatedNews.length > 0 && (
          <div className="mt-12">
            <h2 className="text-2xl font-heading font-bold text-gray-900 mb-6">
              Related News
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {relatedNews.map((news) => (
                <Link
                  key={news.id}
                  to={`/news/${news.id}`}
                  className="bg-white rounded-lg shadow-md hover:shadow-lg transition-shadow duration-200 overflow-hidden"
                >
                  <div className="p-6">
                    <span className="px-2 py-1 bg-primary-100 text-primary-800 text-xs font-medium rounded-full uppercase tracking-wide">
                      {news.category}
                    </span>
                    <h3 className="text-lg font-semibold text-gray-900 mt-3 mb-2 line-clamp-2">
                      {news.title}
                    </h3>
                    <p className="text-gray-600 text-sm mb-3 line-clamp-2">
                      {news.excerpt}
                    </p>
                    <div className="flex items-center text-xs text-gray-500">
                      <Calendar className="h-3 w-3 mr-1" />
                      <span>{formatDate(news.publishedAt)}</span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default NewsDetailPage;
