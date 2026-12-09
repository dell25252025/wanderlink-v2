
'use client';

import { useEffect, useState, useRef } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { useForm, FormProvider } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2, Trash2, UploadCloud, Save, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { auth } from '@/lib/firebase';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { getUserProfile, updateUserProfile, addProfilePicture, removeProfilePicture } from '@/lib/firebase-actions';
import { formSchema, type FormData } from '@/lib/schema';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import Image from 'next/image';
import { CountrySelect } from '@/components/country-select';
import { GenericSelect } from '@/components/generic-select';
import { DateRangePicker } from '@/components/ui/date-range-picker';
import { travelIntentions, travelStyles, travelActivities } from '@/lib/options';
import { Separator } from '@/components/ui/separator';
import { Capacitor } from '@capacitor/core';
import { Camera, CameraSource, CameraResultType } from '@capacitor/camera';


const MAX_PHOTOS = 6;

const allLanguages = [
    { id: 'fr', label: 'Français' },
    { id: 'en', label: 'Anglais' },
    { id: 'es', label: 'Espagnol' },
    { id: 'ar', label: 'Arabe' },
    { id: 'zh', label: 'Mandarin' },
    { id: 'hi', label: 'Hindi' },
    { id: 'bn', label: 'Bengali' },
    { id: 'pt', label: 'Portugais' },
    { id: 'ru', label: 'Russe' },
    { id: 'ja', label: 'Japonais' },
    { id: 'de', label: 'Allemand' },
    { id: 'jv', label: 'Javanais' },
    { id: 'ko', label: 'Coréen' },
    { id: 'te', label: 'Télougou' },
    { id: 'mr', label: 'Marathi' },
    { id: 'tr', label: 'Turc' },
    { id: 'ta', label: 'Tamoul' },
    { id: 'vi', label: 'Vietnamien' },
    { id: 'ur', label: 'Ourdou' },
    { id: 'it', label: 'Italien' },
    { id: 'th', label: 'Thaï' },
    { id: 'gu', label: 'Gujarati' },
    { id: 'fa', label: 'Persan' },
    { id: 'pl', label: 'Polonais' },
    { id: 'uk', label: 'Ukrainien' },
    { id: 'ro', label: 'Roumain' },
    { id: 'nl', label: 'Néerlandais' },
    { id: 'el', label: 'Grec' },
    { id: 'sv', label: 'Suédois' },
    { id: 'he', label: 'Hébreu' },
];

export default function EditProfileClientPage() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const profileId = searchParams.get('id');
    const source = searchParams.get('source');
    const intentionFromUrl = searchParams.get('intention');
    const { toast } = useToast();
    const [currentUser, setCurrentUser] = useState<User | null>(null);
    const [authLoading, setAuthLoading] = useState(true);
    const [profileLoading, setProfileLoading] = useState(true); // Keep loading state
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const methods = useForm<FormData>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            firstName: '',
            age: undefined,
            gender: undefined,
            profilePictures: [],
            bio: '',
            languages: [],
            location: '',
            height: undefined,
            weight: undefined,
            tobacco: undefined,
            alcohol: undefined,
            cannabis: undefined,
            destination: 'Toutes',
            dates: { from: undefined, to: undefined },
            flexibleDates: false,
            travelStyle: 'Tous',
            activities: 'Toutes',
            intention: undefined, // Initialize as undefined
        },
    });

    const { control, handleSubmit, setValue, getValues, watch, reset } = methods;
    const profilePictures = watch('profilePictures') || [];
    const areDatesFlexible = watch('flexibleDates');

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, (user) => {
            if (user && user.uid === profileId) {
                setCurrentUser(user);
                const fetchProfile = async () => {
                    try {
                        const profileData = await getUserProfile(user.uid);
                        const intentionFromUrl = searchParams.get('intention'); // Re-read inside useEffect

                        if (profileData) {
                            // Existing user: merge data from DB and URL
                            const defaults = {
                                firstName: profileData.firstName || '',
                                age: profileData.age,
                                gender: profileData.gender,
                                profilePictures: profileData.profilePictures || [],
                                bio: profileData.bio || '',
                                languages: profileData.languages || [],
                                location: profileData.location || '',
                                height: profileData.height,
                                weight: profileData.weight,
                                tobacco: profileData.tobacco,
                                alcohol: profileData.alcohol,
                                cannabis: profileData.cannabis,
                                destination: profileData.destination || 'Toutes',
                                dates: {
                                    from: profileData.dates?.from ? new Date(profileData.dates.from) : undefined,
                                    to: profileData.dates?.to ? new Date(profileData.dates.to) : undefined,
                                },
                                flexibleDates: profileData.flexibleDates || false,
                                travelStyle: profileData.travelStyle || 'Tous',
                                activities: profileData.activities || 'Toutes',
                                // Prioritize existing value, but fall back to URL param
                                intention: profileData.intention || intentionFromUrl || '',
                            };
                            reset(defaults);
                        } else {
                            // New user: only source of truth is the URL param
                            reset({ 
                                intention: intentionFromUrl || '',
                                // Set other fields to empty defaults to ensure they are controlled
                                firstName: '',
                                profilePictures: [],
                                languages: [],
                                location: '',
                                bio: '',
                                destination: 'Toutes',
                                travelStyle: 'Tous',
                                activities: 'Toutes',
                                flexibleDates: false,
                             });
                        }
                    } catch (error) {
                       console.error("Failed to fetch profile:", error);
                    } finally {
                        setProfileLoading(false);
                    }
                };
                fetchProfile();
            } else {
                router.push('/login');
            }
            setAuthLoading(false);
        });
        return () => unsubscribe();
    }, [router, profileId, reset, searchParams]); // Added searchParams to dependency array

    const handleAddPictureFromDataUrl = async (dataUrl: string) => {
      if (!currentUser) return;
      setIsUploading(true);
      try {
        const result = await addProfilePicture(currentUser.uid, dataUrl);
        if (result.success && result.url) {
          const currentPictures = getValues('profilePictures') || [];
          setValue('profilePictures', [...currentPictures, result.url], { shouldValidate: true });
        } else {
          throw new Error(result.error || 'Upload failed');
        }
      } catch (error) {
        toast({ variant: "destructive", title: "Erreur d'upload", description: "Une photo n\'a pas pu être ajoutée." });
      } finally {
        setIsUploading(false);
      }
    };
    
    const handleAddClick = async () => {
        const currentPictures = getValues('profilePictures') || [];
        if (currentPictures.length >= MAX_PHOTOS) {
            toast({
                title: "Limite atteinte",
                description: `Vous ne pouvez pas ajouter plus de ${MAX_PHOTOS} photos.`,
                variant: "destructive"
            });
            return;
        }

        if (Capacitor.isNativePlatform()) {
            try {
                const image = await Camera.getPhoto({
                    quality: 90,
                    allowEditing: false,
                    resultType: CameraResultType.DataUrl,
                    source: CameraSource.Prompt,
                });
                if (image.dataUrl) {
                    await handleAddPictureFromDataUrl(image.dataUrl);
                }
            } catch (error) {
                console.info("Photo selection cancelled or failed:", error);
            }
        } else {
            fileInputRef.current?.click();
        }
    };

    const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = async (e) => {
            const dataUrl = e.target?.result as string;
            if (dataUrl) {
                await handleAddPictureFromDataUrl(dataUrl);
            }
        };
        reader.readAsDataURL(file);
         if (fileInputRef.current) fileInputRef.current.value = "";
    };


    const removePicture = async (urlToRemove: string) => {
        if (!currentUser) return;
        try {
            await removeProfilePicture(currentUser.uid, urlToRemove);
            setValue('profilePictures', profilePictures.filter(url => url !== urlToRemove), { shouldValidate: true });
            toast({ title: "Photo supprimée" });
        } catch (error) {
            toast({ variant: "destructive", title: "Erreur", description: "Impossible de supprimer la photo." });
        }
    };

    const onSubmit = async (data: FormData) => {
        if (!currentUser) return;
        setIsSubmitting(true);

        const isOnboarding = source === 'onboarding';
        
        const sanitizedData = { ...data };
        if (sanitizedData.dates?.from && isNaN(new Date(sanitizedData.dates.from).getTime())) {
            sanitizedData.dates.from = undefined;
        }
        if (sanitizedData.dates?.to && isNaN(new Date(sanitizedData.dates.to).getTime())) {
            sanitizedData.dates.to = undefined;
        }

        try {
            if (isOnboarding) {
                if (!sanitizedData.age || !sanitizedData.gender) {
                    toast({
                        variant: 'destructive',
                        title: 'Informations manquantes',
                        description: 'Veuillez renseigner votre âge et votre genre pour finaliser votre profil.',
                    });
                    setIsSubmitting(false);
                    return;
                }
                const dataToSubmit = { ...sanitizedData, onboardingCompleted: true };
                const result = await updateUserProfile(currentUser.uid, dataToSubmit);
                if (!result.success) throw new Error(result.error);
                toast({ title: 'Profil finalisé avec succès !', description: 'Bienvenue sur WanderLink !' });
                router.push('/discover?newProfile=true');
            } else {
                const result = await updateUserProfile(currentUser.uid, sanitizedData);
                if (!result.success) throw new Error(result.error);
                toast({ title: 'Profil mis à jour avec succès !' });
                router.push(`/profile?id=${currentUser.uid}`);
            }
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Une erreur inconnue est survenue.';
            toast({ variant: 'destructive', title: 'Erreur de mise à jour', description: errorMessage });
        } finally {
            setIsSubmitting(false);
        }
    };

    if (authLoading || profileLoading) {
        return <div className="flex min-h-screen items-center justify-center"><Loader2 className="h-12 w-12 animate-spin text-primary" /></div>;
    }

    return (
        <FormProvider {...methods}>
             <header className="fixed top-0 z-20 w-full h-12 flex items-center justify-between border-b bg-background/95 px-2 py-1 backdrop-blur-sm md:px-4">
                <Button onClick={() => router.back()} variant="ghost" size="icon" className="h-8 w-8 -ml-2">
                    <ArrowLeft className="h-5 w-5" />
                    <span className="sr-only">Retour</span>
                </Button>
                <h1 className="text-sm font-semibold">Modifier le profil</h1>
                <div className="w-8"></div>
            </header>
            <main className="pt-12">
                <Form {...methods}>
                    <form onSubmit={handleSubmit(onSubmit)} className="min-h-screen bg-background text-foreground">
                        <div className="max-w-4xl mx-auto p-4">

                            <div className="space-y-6">
                                {/* Section Informations Personnelles */}
                                <div className="p-4 md:p-6 border rounded-lg space-y-4">
                                    <h2 className="text-xl font-semibold">Informations Personnelles</h2>
                                    <FormField control={control} name="firstName" render={({ field }) => (<FormItem><FormLabel>Prénom</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>)} />
                                    <FormField control={control} name="age" render={({ field }) => (<FormItem><FormLabel>Âge</FormLabel><FormControl><Input type="number" {...field} value={field.value ?? ''} onChange={(e) => field.onChange(e.target.value === '' ? undefined : parseInt(e.target.value, 10))} /></FormControl><FormMessage /></FormItem>)} />
                                    <FormField control={control} name="gender" render={({ field }) => (<FormItem><FormLabel>Genre</FormLabel><RadioGroup onValueChange={field.onChange} value={field.value} className="flex space-x-4"><FormItem className="flex items-center space-x-2"><FormControl><RadioGroupItem value="Homme" /></FormControl><FormLabel className="font-normal">Homme</FormLabel></FormItem><FormItem className="flex items-center space-x-2"><FormControl><RadioGroupItem value="Femme" /></FormControl><FormLabel className="font-normal">Femme</FormLabel></FormItem><FormItem className="flex items-center space-x-2"><FormControl><RadioGroupItem value="Autre" /></FormControl><FormLabel className="font-normal">Autre</FormLabel></FormItem></RadioGroup><FormMessage /></FormItem>)} />
                                    <FormField control={control} name="height" render={({ field }) => (<FormItem><FormLabel>Taille (cm)</FormLabel><FormControl><Input type="number" {...field} placeholder="Ex: 175" value={field.value ?? ''} onChange={e => field.onChange(e.target.value === '' ? undefined : parseInt(e.target.value))} /></FormControl><FormMessage /></FormItem>)} />
                                    <FormField control={control} name="weight" render={({ field }) => (<FormItem><FormLabel>Poids (kg)</FormLabel><FormControl><Input type="number" {...field} placeholder="Ex: 70" value={field.value ?? ''} onChange={e => field.onChange(e.target.value === '' ? undefined : parseInt(e.target.value))} /></FormControl><FormMessage /></FormItem>)} />
                                    <FormField control={control} name="bio" render={({ field }) => (<FormItem><FormLabel>Description</FormLabel><FormControl><Textarea {...field} /></FormControl><FormMessage /></FormItem>)} />
                                     <FormField
                                        control={control}
                                        name="languages"
                                        render={() => (
                                            <FormItem>
                                                <div className="mb-4">
                                                <FormLabel className="text-base">Langues que je parle</FormLabel>
                                                </div>
                                                <div className="grid grid-cols-2 md:grid-cols-3 gap-4 max-h-60 overflow-y-auto p-2 border rounded-md">
                                                    {allLanguages.map((item) => (
                                                    <FormField
                                                        key={item.id}
                                                        control={control}
                                                        name="languages"
                                                        render={({ field }) => {
                                                        return (
                                                            <FormItem
                                                            key={item.id}
                                                            className="flex flex-row items-start space-x-3 space-y-0"
                                                            >
                                                            <FormControl>
                                                                <Checkbox
                                                                checked={field.value?.includes(item.label)}
                                                                onCheckedChange={(checked) => {
                                                                    return checked
                                                                    ? field.onChange([...(field.value || []), item.label])
                                                                    : field.onChange(
                                                                        field.value?.filter(
                                                                            (value: string) => value !== item.label
                                                                        )
                                                                        )
                                                                }}
                                                                />
                                                            </FormControl>
                                                            <FormLabel className="font-normal">
                                                                {item.label}
                                                            </FormLabel>
                                                            </FormItem>
                                                        )
                                                        }}
                                                    />
                                                    ))}
                                                </div>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                </div>
                                
                                {/* Section Photos */}
                                <div className="p-4 md:p-6 border rounded-lg space-y-4">
                                    <h2 className="text-xl font-semibold">Mes Photos</h2>
                                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                        {profilePictures.map((src, index) => (
                                            <div key={index} className="relative aspect-square">
                                                <Image src={src} alt={`Photo ${index + 1}`} fill className="object-cover rounded-md" />
                                                <Button type="button" variant="destructive" size="icon" className="absolute top-1 right-1 h-6 w-6" onClick={() => removePicture(src)}><Trash2 className="h-4 w-4" /></Button>
                                            </div>
                                        ))}
                                        {profilePictures.length < MAX_PHOTOS && (
                                            <div className="aspect-square flex items-center justify-center border-2 border-dashed rounded-md cursor-pointer hover:bg-muted" onClick={handleAddClick}>
                                                <div className="text-center text-muted-foreground">{isUploading ? <Loader2 className="h-8 w-8 animate-spin mx-auto" /> : <><UploadCloud className="h-8 w-8 mx-auto" /><span className="text-sm mt-2">Ajouter</span></>}</div>
                                            </div>
                                        )}
                                    </div>
                                    <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleFileSelect} disabled={isUploading} />
                                </div>
                                
                                {/* Section Style de Vie */}
                                <div className="p-4 md:p-6 border rounded-lg space-y-4">
                                    <h2 className="text-xl font-semibold">Style de Vie</h2>
                                    <FormField control={control} name="tobacco" render={({ field }) => (<FormItem><FormLabel>Tabac</FormLabel><Select onValueChange={field.onChange} value={field.value}><FormControl><SelectTrigger><SelectValue placeholder="Sélectionnez une option" /></SelectTrigger></FormControl><SelectContent><SelectItem value="Non-fumeur">Non-fumeur</SelectItem><SelectItem value="Occasionnellement">Occasionnellement</SelectItem><SelectItem value="Régulièrement">Régulièrement</SelectItem></SelectContent></Select><FormMessage /></FormItem>)} />
                                    <FormField control={control} name="alcohol" render={({ field }) => (<FormItem><FormLabel>Alcool</FormLabel><Select onValueChange={field.onChange} value={field.value}><FormControl><SelectTrigger><SelectValue placeholder="Sélectionnez une option" /></SelectTrigger></FormControl><SelectContent><SelectItem value="Jamais">Jamais</SelectItem><SelectItem value="Occasionnellement">Occasionnellement</SelectItem><SelectItem value="Souvent">Souvent</SelectItem></SelectContent></Select><FormMessage /></FormItem>)} />
                                    <FormField control={control} name="cannabis" render={({ field }) => (<FormItem><FormLabel>Cannabis</FormLabel><Select onValueChange={field.onChange} value={field.value}><FormControl><SelectTrigger><SelectValue placeholder="Sélectionnez une option" /></SelectTrigger></FormControl><SelectContent><SelectItem value="Non-fumeur">Non-fumeur</SelectItem><SelectItem value="Occasionnellement">Occasionnellement</SelectItem><SelectItem value="Régulièrement">Régulièrement</SelectItem></SelectContent></Select><FormMessage /></FormItem>)} />
                                </div>

                                {/* Section Voyage */}
                                <div className="p-4 md:p-6 border rounded-lg space-y-4">
                                    <h2 className="text-xl font-semibold">Mon Prochain Voyage</h2>
                                    
                                    <div className="rounded-lg border bg-card p-4">
                                        <FormField
                                            control={control}
                                            name="destination"
                                            render={({ field }) => (
                                                <FormItem className="flex items-center justify-between">
                                                    <FormLabel className="text-muted-foreground">Je veux aller à</FormLabel>
                                                    <FormControl>
                                                        <CountrySelect 
                                                            className="w-auto md:w-[250px]"
                                                            value={field.value} 
                                                            onValueChange={field.onChange} 
                                                            placeholder="Toutes"
                                                        />
                                                    </FormControl>
                                                    <FormMessage />
                                                </FormItem>
                                            )}
                                        />
                                    </div>

                                    <div className="rounded-lg border bg-card p-4 space-y-4">
                                        <FormField
                                            control={control}
                                            name="dates"
                                            render={({ field }) => (
                                                <FormItem>
                                                    <FormControl>
                                                        <DateRangePicker 
                                                            date={field.value} 
                                                            onDateChange={field.onChange} 
                                                            disabled={areDatesFlexible} 
                                                        />
                                                    </FormControl>
                                                    <FormMessage />
                                                </FormItem>
                                            )}
                                        />
                                        <FormField
                                            control={control}
                                            name="flexibleDates"
                                            render={({ field }) => (
                                                <FormItem className="flex items-center space-x-2 pt-2">
                                                    <FormControl>
                                                        <Checkbox
                                                            id="flexible-dates"
                                                            checked={field.value}
                                                            onCheckedChange={field.onChange}
                                                        />
                                                    </FormControl>
                                                    <FormLabel htmlFor="flexible-dates" className="font-normal">Mes dates sont flexibles</FormLabel>
                                                </FormItem>
                                            )}
                                        />
                                    </div>
                                    
                                    <div className="rounded-lg border bg-card p-4 space-y-2">
                                        <FormField
                                            control={control}
                                            name="intention"
                                            render={({ field }) => (
                                                <FormItem className="flex items-center justify-between text-sm">
                                                    <FormLabel className="text-muted-foreground">Intention</FormLabel>
                                                    <FormControl>
                                                        <GenericSelect 
                                                            className="w-auto md:w-[250px]"
                                                            value={field.value || ''} 
                                                            onValueChange={field.onChange} 
                                                            options={travelIntentions} 
                                                            placeholder="Toutes"
                                                        />
                                                    </FormControl>
                                                    <FormMessage />
                                                </FormItem>
                                            )}
                                        />
                                        <Separator />
                                        <FormField
                                            control={control}
                                            name="travelStyle"
                                            render={({ field }) => (
                                                <FormItem className="flex items-center justify-between text-sm">
                                                    <FormLabel className="text-muted-foreground">Style de voyage</FormLabel>
                                                    <FormControl>
                                                        <GenericSelect 
                                                            className="w-auto md:w-[250px]"
                                                            value={field.value || ''} 
                                                            onValueChange={field.onChange} 
                                                            options={travelStyles} 
                                                            placeholder="Tous"
                                                        />
                                                    </FormControl>
                                                    <FormMessage />
                                                </FormItem>
                                            )}
                                        />
                                        <Separator />
                                        <FormField
                                            control={control}
                                            name="activities"
                                            render={({ field }) => (
                                                <FormItem className="flex items-center justify-between text-sm">
                                                    <FormLabel className="text-muted-foreground">Activités</FormLabel>
                                                    <FormControl>
                                                        <GenericSelect 
                                                            className="w-auto md:w-[250px]"
                                                            value={field.value || ''} 
                                                            onValueChange={field.onChange} 
                                                            options={travelActivities} 
                                                            placeholder="Toutes"
                                                        />
                                                    </FormControl>
                                                    <FormMessage />
                                                </FormItem>
                                            )}
                                        />
                                    </div>
                                </div>

                                <div className="flex justify-end pt-4 pb-16">
                                    <Button type="submit" size="lg" disabled={isSubmitting}>
                                        {isSubmitting ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Sauvegarde...</> : <><Save className="mr-2 h-4 w-4" />Sauvegarder</>}
                                    </Button>
                                </div>
                            </div>
                        </div>
                    </form>
                </Form>
            </main>
        </FormProvider>
    );
}
