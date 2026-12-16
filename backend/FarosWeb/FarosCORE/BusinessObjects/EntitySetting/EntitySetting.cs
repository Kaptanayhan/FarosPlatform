using DevExpress.ExpressApp.DC;
using DevExpress.ExpressApp.Utils;
using DevExpress.Persistent.Base;
using DevExpress.Persistent.Validation;
using DevExpress.Xpo;
using FarosCORE;
using System;
using System.ComponentModel;
using System.Linq;
using System.Text.Json.Serialization;

namespace FarosCore;

[DefaultClassOptions]
[NavigationItem("Ayarlar")]
[XafDisplayName("Nesne & Sistem Ayarları")]
[RuleCriteria("EntitySetting_UniqueType", DefaultContexts.Save,
    "Not [<EntitySetting>][TargetType = ^.TargetType and Oid != ^.Oid]",
    CustomMessageTemplate = "Bu tablo için zaten bir ayar kaydı var! Mevcut kaydı düzenleyiniz.",
    ResultType = ValidationResultType.Error)]
public class EntitySetting : CoreEntity
{
    public EntitySetting(Session session) : base(session) { }

    // ==========================================
    // 1. HEDEF TABLO SEÇİMİ
    // ==========================================
    private Type _targetType;
    [Indexed(Unique = true)]
    [Browsable(false), ValueConverter(typeof(TypeToStringConverter))]
    [JsonIgnore] // Web API JSON serileştirmesinde Type hatasını önler
    public Type TargetType
    {
        get => _targetType;
        set => SetPropertyValue(nameof(TargetType), ref _targetType, value);
    }

    // React / Web API üzerinden string olarak Tip Adı alıp verebilmek için güvenli köprü:
    [NonPersistent]
    public string TargetTypeFullName
    {
        get => TargetType?.FullName;
        set
        {
            if (!string.IsNullOrEmpty(value))
            {
                var foundType = AppDomain.CurrentDomain.GetAssemblies()
                    .SelectMany(a => a.GetTypes())
                    .FirstOrDefault(t => t.FullName == value || t.Name == value);
                if (foundType != null) TargetType = foundType;
            }
        }
    }

    // ==========================================
    // 2. OTOMATİK NUMARATÖR (SEQUENCE) ENTEGRASYONU
    // ==========================================
    private bool _enableAutoNumbering;
    [ImmediatePostData]
    [XafDisplayName("Otomatik Numaratör Kullanılsın mı?")]
    public bool EnableAutoNumbering
    {
        get => _enableAutoNumbering;
        set => SetPropertyValue(nameof(EnableAutoNumbering), ref _enableAutoNumbering, value);
    }

    private DocumentSequence _documentSequence;
    [XafDisplayName("Numaratör Şablonu")]
    [DataSourceCriteria("TargetType = '@This.TargetType'")]
    public DocumentSequence DocumentSequence
    {
        get => _documentSequence;
        set => SetPropertyValue(nameof(DocumentSequence), ref _documentSequence, value);
    }

    // ==========================================
    // 3. GOOGLE DRIVE ENTEGRASYONU
    // ==========================================
    private bool _enableGoogleDrive;
    [ImmediatePostData]
    [XafDisplayName("Google Drive Entegrasyonu Olsun mu?")]
    public bool EnableGoogleDrive
    {
        get => _enableGoogleDrive;
        set => SetPropertyValue(nameof(EnableGoogleDrive), ref _enableGoogleDrive, value);
    }

    private GoogleFolders _defaultGoogleFolder;
    [XafDisplayName("Varsayılan Google Drive Klasörü")]
    public GoogleFolders DefaultGoogleFolder
    {
        get => _defaultGoogleFolder;
        set => SetPropertyValue(nameof(DefaultGoogleFolder), ref _defaultGoogleFolder, value);
    }

    // ==========================================
    // 4. İŞ TAKİBİ (TASK TRACKING) ENTEGRASYONU
    // ==========================================
    private bool _enableTaskTracking;
    [XafDisplayName("İş Takibi (Task) Yapılabilsin mi?")]
    public bool EnableTaskTracking
    {
        get => _enableTaskTracking;
        set => SetPropertyValue(nameof(EnableTaskTracking), ref _enableTaskTracking, value);
    }

    // ==========================================
    // 5. DİNAMİK İÇERİK & CUSTOM UI COMPONENT MAPPER
    // ==========================================
    private bool _hasDynamicContent;
    [ImmediatePostData]
    [XafDisplayName("Dinamik İçerik (Custom UI) Kullanılsın mı?")]
    public bool HasDynamicContent
    {
        get => _hasDynamicContent;
        set => SetPropertyValue(nameof(HasDynamicContent), ref _hasDynamicContent, value);
    }

    private string _mappedRazorComponent;
    [XafDisplayName("Eşleşen UI Bileşeni")]
    public string MappedRazorComponent
    {
        get => _mappedRazorComponent;
        set => SetPropertyValue(nameof(MappedRazorComponent), ref _mappedRazorComponent, value);
    }
}