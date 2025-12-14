"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Upload } from "lucide-react";
import { useRouter } from "next/navigation";

export const ImportButton = () => {
    const [open, setOpen] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const router = useRouter();

    const onUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (!e.target.files?.[0]) return;

        setIsLoading(true);
        const file = e.target.files[0];
        const formData = new FormData();
        formData.append("file", file);

        try {
            const response = await fetch("/api/transactions/import", {
                method: "POST",
                body: formData,
            });

            if (!response.ok) {
                throw new Error("Import failed");
            }

            router.refresh();
            setOpen(false);
        } catch (error) {
            console.error(error);
            // Add toast notification here
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button size="sm" className="gap-2">
                    <Upload className="h-4 w-4" />
                    Import
                </Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Import Transactions</DialogTitle>
                </DialogHeader>
                <div className="flex flex-col gap-4 py-4">
                    <p className="text-sm text-muted-foreground">
                        Supported formats: CSV, QFX, OFX, QIF
                    </p>
                    <Input
                        type="file"
                        accept=".csv,.qfx,.ofx,.qif"
                        onChange={onUpload}
                        disabled={isLoading}
                    />
                    {isLoading && <div className="text-sm text-center">Importing...</div>}
                </div>
            </DialogContent>
        </Dialog>
    );
};
