import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
    return {
        name: "Donewell",
        short_name: "Donewell",
        description: "One clear list for a focused day.",
        start_url: "/",
        display: "standalone",
        background_color: "#090d0b",
        theme_color: "#10b981",
        icons: [
            {
                src: "/icons/icon-192x192.png",
                sizes: "192x192",
                type: "image/png",
            },
            {
                src: "/icons/icon-512x512.png",
                sizes: "512x512",
                type: "image/png",
            },
        ],
    };
}